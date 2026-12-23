import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { studyAiProvider } from "@/lib/ai/provider";
import { calculatePageProgress } from "@/lib/progress/engine";
import type { DocumentChunk } from "@/types/document";
import type { QuizQuestion } from "@/types/conversation";

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured." }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const documentId = String(body.documentId || "");
  const pageNumber = Math.max(1, Number(body.pageNumber) || 1);

  const { data: doc } = await supabase
    .from("documents")
    .select("id, title")
    .eq("id", documentId)
    .eq("user_id", user.id)
    .single();
  if (!doc) return NextResponse.json({ error: "Document not found." }, { status: 404 });

  const { data: chunks } = await supabase
    .from("document_chunks")
    .select("id, document_id, page_number, chunk_index, content")
    .eq("document_id", documentId)
    .eq("user_id", user.id)
    .gte("page_number", Math.max(1, pageNumber - 1))
    .lte("page_number", pageNumber + 1)
    .limit(6);

  const result = await studyAiProvider.generateQuiz({
    documentTitle: doc.title,
    chunks: (chunks || []) as DocumentChunk[],
    questionCount: 4,
  });

  if (result.usedFallback || result.questions.length === 0) {
    return NextResponse.json(
      {
        error: "Quiz generation requires OPENAI_API_KEY configured on the server.",
        usedFallback: true,
      },
      { status: 503 }
    );
  }

  const pageNumbers = Array.from(new Set(result.questions.map((q) => q.pageNumber)));

  const { data: quiz } = await supabase
    .from("quizzes")
    .insert({
      user_id: user.id,
      document_id: documentId,
      title: `${doc.title} · Page ${pageNumber} Check`,
      page_numbers: pageNumbers,
      questions: result.questions,
    })
    .select()
    .single();

  return NextResponse.json({ quiz });
}

export async function PUT(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured." }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const quizId = String(body.quizId || "");
  const answers = (body.answers || {}) as Record<string, number>;

  const { data: quiz } = await supabase
    .from("quizzes")
    .select("*")
    .eq("id", quizId)
    .eq("user_id", user.id)
    .single();
  if (!quiz) return NextResponse.json({ error: "Quiz not found." }, { status: 404 });

  const questions = (quiz.questions || []) as QuizQuestion[];
  let correctCount = 0;
  const pageBuckets = new Map<number, { correct: number; total: number }>();

  for (const q of questions) {
    const bucket = pageBuckets.get(q.pageNumber) || { correct: 0, total: 0 };
    bucket.total++;
    if (answers[q.id] === q.correctIndex) {
      correctCount++;
      bucket.correct++;
    }
    pageBuckets.set(q.pageNumber, bucket);
  }

  const scorePercent =
    questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;

  const pageScores: Record<number, number> = {};
  for (const [page, b] of pageBuckets.entries()) {
    const pScore = Math.round((b.correct / b.total) * 100);
    pageScores[page] = pScore;

    const { data: existing } = await supabase
      .from("page_progress")
      .select("*")
      .eq("document_id", quiz.document_id)
      .eq("page_number", page)
      .eq("user_id", user.id)
      .maybeSingle();

    const breakdown = calculatePageProgress({
      active_reading_seconds: existing?.active_reading_seconds || 0,
      visit_count: Math.max(1, existing?.visit_count || 1),
      questions_count: existing?.questions_count || 0,
      explanations_count: existing?.explanations_count || 0,
      bookmarks_count: existing?.bookmarks_count || 0,
      highlights_count: existing?.highlights_count || 0,
      quiz_score: pScore,
      scroll_ratio: existing?.scroll_ratio || 0,
      manual_status_override: existing?.manual_status_override ?? null,
    });

    await supabase.from("page_progress").upsert(
      {
        document_id: quiz.document_id,
        user_id: user.id,
        page_number: page,
        status: breakdown.recommendedStatus,
        quiz_score: pScore,
        engagement_score: breakdown.engagementScore,
        mastery_score: breakdown.masteryScore,
        overall_score: breakdown.overallScore,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "document_id,page_number" }
    );
  }

  const { data: attempt } = await supabase
    .from("quiz_attempts")
    .insert({
      quiz_id: quizId,
      user_id: user.id,
      document_id: quiz.document_id,
      answers,
      score_percent: scorePercent,
      correct_count: correctCount,
      total_count: questions.length,
      page_scores: pageScores,
    })
    .select()
    .single();

  await supabase.from("activity_events").insert({
    user_id: user.id,
    document_id: quiz.document_id,
    page_number: (quiz.page_numbers || [])[0] || 1,
    event_type: "quiz_completed",
    metadata: { scorePercent, correctCount, totalCount: questions.length },
  });

  return NextResponse.json({ attempt, scorePercent, correctCount, totalCount: questions.length, pageScores });
}
