import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { keywordRankChunks, studyAiProvider } from "@/lib/ai/provider";
import { calculatePageProgress } from "@/lib/progress/engine";
import type { AiActionType } from "@/types/conversation";
import type { DocumentChunk } from "@/types/document";

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured." }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const documentId = String(body.documentId || "");
  const conversationId = String(body.conversationId || "");
  const prompt = String(body.prompt || "").trim();
  const actionType = (body.actionType || "question") as AiActionType;
  const currentPage = Math.max(1, Number(body.currentPage) || 1);
  const selectedText = body.selectedText ? String(body.selectedText).trim() : undefined;

  if (!documentId || !conversationId || !prompt) {
    return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
  }

  const { data: doc } = await supabase
    .from("documents")
    .select("id, title")
    .eq("id", documentId)
    .eq("user_id", user.id)
    .single();

  if (!doc) return NextResponse.json({ error: "Document not found." }, { status: 404 });

  // Retrieve relevant chunks via pgvector semantic search, with lexical fallback
  let retrievedChunks: DocumentChunk[] = [];
  const searchQuery = selectedText ? `${prompt} ${selectedText}` : prompt;

  try {
    const [queryEmbedding] = await studyAiProvider.embedTexts([searchQuery]);
    if (queryEmbedding && queryEmbedding.length > 0) {
      const { data: matched } = await supabase.rpc("match_document_chunks", {
        query_embedding: queryEmbedding,
        match_document_id: documentId,
        match_count: 6,
        match_threshold: 0.2,
      });
      if (matched && matched.length > 0) {
        retrievedChunks = matched.map((m: Record<string, unknown>) => ({
          id: String(m.id),
          document_id: documentId,
          page_number: Number(m.page_number),
          chunk_index: Number(m.chunk_index),
          content: String(m.content),
          similarity: Number(m.similarity),
        }));
      }
    }
  } catch {
    retrievedChunks = [];
  }

  // Fallback to keyword ranking over stored chunks / pages
  if (retrievedChunks.length === 0) {
    const { data: allChunks } = await supabase
      .from("document_chunks")
      .select("id, document_id, page_number, chunk_index, content")
      .eq("document_id", documentId)
      .eq("user_id", user.id)
      .limit(120);

    if (allChunks && allChunks.length > 0) {
      retrievedChunks = keywordRankChunks(
        searchQuery,
        allChunks as DocumentChunk[],
        currentPage,
        5
      );
    } else {
      const { data: pageRows } = await supabase
        .from("document_pages")
        .select("id, document_id, page_number, text_content")
        .eq("document_id", documentId)
        .eq("user_id", user.id)
        .gte("page_number", Math.max(1, currentPage - 1))
        .lte("page_number", currentPage + 1);

      retrievedChunks = (pageRows || []).map((p, idx) => ({
        id: p.id,
        document_id: documentId,
        page_number: p.page_number,
        chunk_index: idx,
        content: p.text_content,
      }));
    }
  }

  // Load recent conversation history for context
  const { data: priorMessages } = await supabase
    .from("messages")
    .select("role, content")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .limit(6);

  const history = (priorMessages || [])
    .reverse()
    .filter((m) => m.role === "user" || m.role === "assistant")
    .map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));

  // Persist user message
  const { data: userMessage } = await supabase
    .from("messages")
    .insert({
      conversation_id: conversationId,
      document_id: documentId,
      user_id: user.id,
      role: "user",
      content: prompt,
      citations: [],
      action_type: actionType,
      target_page: currentPage,
    })
    .select()
    .single();

  // Generate grounded AI response
  const aiResult = await studyAiProvider.generateGroundedAnswer({
    documentTitle: doc.title,
    actionType,
    prompt,
    currentPage,
    selectedText,
    chunks: retrievedChunks,
    history,
  });

  // Persist assistant message
  const { data: assistantMessage } = await supabase
    .from("messages")
    .insert({
      conversation_id: conversationId,
      document_id: documentId,
      user_id: user.id,
      role: "assistant",
      content: aiResult.content,
      citations: aiResult.citations,
      action_type: actionType,
      target_page: currentPage,
    })
    .select()
    .single();

  // Update page progress (questions/explanations NEVER alone mark a page as mastered)
  const { data: existingProg } = await supabase
    .from("page_progress")
    .select("*")
    .eq("document_id", documentId)
    .eq("page_number", currentPage)
    .eq("user_id", user.id)
    .maybeSingle();

  const isExplanation = actionType !== "question";
  const nextQuestions = (existingProg?.questions_count || 0) + (isExplanation ? 0 : 1);
  const nextExplanations = (existingProg?.explanations_count || 0) + (isExplanation ? 1 : 0);

  const breakdown = calculatePageProgress({
    active_reading_seconds: existingProg?.active_reading_seconds || 0,
    visit_count: Math.max(1, existingProg?.visit_count || 1),
    questions_count: nextQuestions,
    explanations_count: nextExplanations,
    bookmarks_count: existingProg?.bookmarks_count || 0,
    highlights_count: existingProg?.highlights_count || 0,
    quiz_score: existingProg?.quiz_score ?? null,
    scroll_ratio: existingProg?.scroll_ratio || 0,
    manual_status_override: existingProg?.manual_status_override ?? null,
  });

  await supabase.from("page_progress").upsert(
    {
      document_id: documentId,
      user_id: user.id,
      page_number: currentPage,
      status: breakdown.recommendedStatus,
      questions_count: nextQuestions,
      explanations_count: nextExplanations,
      engagement_score: breakdown.engagementScore,
      mastery_score: breakdown.masteryScore,
      overall_score: breakdown.overallScore,
      last_visited_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "document_id,page_number" }
  );

  await supabase.from("activity_events").insert({
    user_id: user.id,
    document_id: documentId,
    page_number: currentPage,
    event_type: isExplanation ? "explanation_generated" : "question_asked",
    metadata: { actionType, prompt: prompt.slice(0, 140) },
  });

  return NextResponse.json({
    userMessage,
    assistantMessage,
    usedFallback: aiResult.usedFallback,
  });
}
