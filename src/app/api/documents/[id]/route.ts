import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured." }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: doc, error } = await supabase
    .from("documents")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (error || !doc) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }

  const [
    { data: signed },
    { data: pages },
    { data: progress },
    { data: bookmarks },
    { data: highlights },
    { data: conversations },
    { data: quizzes },
  ] = await Promise.all([
    supabase.storage.from("documents").createSignedUrl(doc.storage_path, 3600),
    supabase
      .from("document_pages")
      .select("id, page_number, heading, text_content, word_count")
      .eq("document_id", id)
      .order("page_number", { ascending: true }),
    supabase.from("page_progress").select("*").eq("document_id", id).eq("user_id", user.id),
    supabase
      .from("bookmarks")
      .select("*")
      .eq("document_id", id)
      .eq("user_id", user.id)
      .order("page_number", { ascending: true }),
    supabase
      .from("highlights")
      .select("*")
      .eq("document_id", id)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("conversations")
      .select("*")
      .eq("document_id", id)
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false }),
    supabase
      .from("quizzes")
      .select("*")
      .eq("document_id", id)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  let activeConversation = conversations?.[0] || null;
  if (!activeConversation) {
    const { data: created } = await supabase
      .from("conversations")
      .insert({
        user_id: user.id,
        document_id: id,
        title: `${doc.title} Tutor`,
      })
      .select()
      .single();
    activeConversation = created;
  }

  const { data: messages } = activeConversation
    ? await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", activeConversation.id)
        .order("created_at", { ascending: true })
    : { data: [] };

  // Update last opened timestamp
  await supabase
    .from("documents")
    .update({ last_opened_at: new Date().toISOString() })
    .eq("id", id);

  return NextResponse.json({
    document: { ...doc, signed_url: signed?.signedUrl || null },
    pages: pages || [],
    progress: progress || [],
    bookmarks: bookmarks || [],
    highlights: highlights || [],
    conversation: activeConversation,
    messages: messages || [],
    quizzes: quizzes || [],
  });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured." }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const title = String(body.title || "").trim();
  if (!title) return NextResponse.json({ error: "Title cannot be empty." }, { status: 400 });

  const { data, error } = await supabase
    .from("documents")
    .update({ title, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ document: data });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured." }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: doc } = await supabase
    .from("documents")
    .select("storage_path")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (doc?.storage_path) {
    await supabase.storage.from("documents").remove([doc.storage_path]);
  }

  const { error } = await supabase
    .from("documents")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ deleted: true });
}
