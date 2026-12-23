import crypto from "crypto";
import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { chunkExtractedPages, extractPdfPagesFromBuffer } from "@/lib/pdf/chunker";
import { studyAiProvider } from "@/lib/ai/provider";

const MAX_FILE_BYTES = 50 * 1024 * 1024; // 50MB

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured. Add environment variables in .env.local." },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const customTitle = String(formData.get("title") || "").trim();

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Missing PDF file." }, { status: 400 });
    }
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      return NextResponse.json({ error: "Only PDF files are supported." }, { status: 400 });
    }
    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json({ error: "File exceeds the 50 MB limit." }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    const fileHash = crypto.createHash("sha256").update(bytes).digest("hex");

    // Duplicate detection scoped to user
    const { data: existing } = await supabase
      .from("documents")
      .select("id, title")
      .eq("user_id", user.id)
      .eq("file_hash", fileHash)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        {
          duplicate: true,
          document: existing,
          message: `"${existing.title}" is already in your library.`,
        },
        { status: 200 }
      );
    }

    const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `${user.id}/${Date.now()}-${cleanName}`;
    const docTitle = customTitle || file.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").trim();

    // 1. Insert document in uploading state
    const { data: doc, error: insertError } = await supabase
      .from("documents")
      .insert({
        user_id: user.id,
        title: docTitle,
        file_name: file.name,
        storage_path: storagePath,
        file_size: file.size,
        mime_type: "application/pdf",
        file_hash: fileHash,
        status: "uploading",
      })
      .select()
      .single();

    if (insertError || !doc) {
      return NextResponse.json(
        { error: insertError?.message || "Failed to create document record." },
        { status: 500 }
      );
    }

    // 2. Upload binary PDF to Supabase private Storage
    const { error: uploadError } = await supabase.storage
      .from("documents")
      .upload(storagePath, bytes, { contentType: "application/pdf", upsert: false });

    if (uploadError) {
      await supabase
        .from("documents")
        .update({ status: "failed", error_message: uploadError.message })
        .eq("id", doc.id);
      return NextResponse.json({ error: uploadError.message }, { status: 500 });
    }

    // 3. Extract text preserving exact PDF page numbers
    await supabase.from("documents").update({ status: "extracting" }).eq("id", doc.id);

    let extracted;
    try {
      extracted = await extractPdfPagesFromBuffer(bytes);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "PDF extraction failed.";
      await supabase
        .from("documents")
        .update({ status: "failed", error_message: msg })
        .eq("id", doc.id);
      return NextResponse.json({ error: msg }, { status: 500 });
    }

    // Build basic table of contents from page headings
    const toc = extracted.pages
      .filter((p) => p.heading && p.heading.length <= 72)
      .slice(0, 40)
      .map((p) => ({ title: p.heading!, pageNumber: p.pageNumber, level: 1 }));

    if (extracted.pages.length > 0) {
      await supabase.from("document_pages").insert(
        extracted.pages.map((p) => ({
          document_id: doc.id,
          user_id: user.id,
          page_number: p.pageNumber,
          heading: p.heading,
          text_content: p.textContent,
          word_count: p.wordCount,
        }))
      );
    }

    // 4. Chunk content & generate embeddings if OpenAI key is configured
    await supabase
      .from("documents")
      .update({
        status: "embedding",
        page_count: extracted.pageCount,
        toc_json: toc,
      })
      .eq("id", doc.id);

    const chunks = chunkExtractedPages(extracted.pages);
    let embeddings: number[][] = [];
    if (chunks.length > 0) {
      try {
        embeddings = await studyAiProvider.embedTexts(chunks.map((c) => c.content));
      } catch {
        // Proceed without embeddings so keyword retrieval still works
        embeddings = [];
      }

      const rows = chunks.map((chunk, idx) => ({
        document_id: doc.id,
        user_id: user.id,
        page_number: chunk.pageNumber,
        chunk_index: chunk.chunkIndex,
        content: chunk.content,
        token_count: chunk.tokenCount,
        embedding: embeddings[idx] ? embeddings[idx] : null,
      }));

      // Insert in manageable batches
      for (let i = 0; i < rows.length; i += 100) {
        await supabase.from("document_chunks").insert(rows.slice(i, i + 100));
      }
    }

    // 5. Mark Ready & record activity
    const { data: readyDoc } = await supabase
      .from("documents")
      .update({ status: "ready", updated_at: new Date().toISOString() })
      .eq("id", doc.id)
      .select()
      .single();

    await supabase.from("activity_events").insert({
      user_id: user.id,
      document_id: doc.id,
      page_number: 1,
      event_type: "document_uploaded",
      metadata: { title: docTitle, pageCount: extracted.pageCount, chunksCount: chunks.length },
    });

    return NextResponse.json({
      document: readyDoc,
      pageCount: extracted.pageCount,
      chunksCount: chunks.length,
      embedded: embeddings.length > 0,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
