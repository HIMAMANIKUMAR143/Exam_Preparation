import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { summarizeDocumentProgress } from "@/lib/progress/engine";
import type { PageProgressRecord } from "@/types/progress";
import type { WeeklyAnalyticsPoint } from "@/types/tracking";

export async function GET() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({
      configured: false,
      overallProgress: 0,
      totalActiveSeconds: 0,
      studiedPages: 0,
      unvisitedPages: 0,
      questionsAsked: 0,
      quizAccuracy: 0,
      weeklyActivity: [],
      documentsBreakdown: [],
      revisionPages: [],
    });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [{ data: docs }, { data: progressRows }, { data: attempts }, { data: activities }, { data: sessions }] =
    await Promise.all([
      supabase.from("documents").select("id, title, page_count").eq("user_id", user.id),
      supabase.from("page_progress").select("*").eq("user_id", user.id),
      supabase.from("quiz_attempts").select("score_percent").eq("user_id", user.id),
      supabase
        .from("activity_events")
        .select("event_type, created_at")
        .eq("user_id", user.id)
        .gte("created_at", new Date(Date.now() - 14 * 86400000).toISOString()),
      supabase
        .from("study_sessions")
        .select("started_at, active_seconds, pages_visited")
        .eq("user_id", user.id)
        .gte("started_at", new Date(Date.now() - 7 * 86400000).toISOString()),
    ]);

  const byDoc = new Map<string, PageProgressRecord[]>();
  for (const row of (progressRows || []) as PageProgressRecord[]) {
    const arr = byDoc.get(row.document_id) || [];
    arr.push(row);
    byDoc.set(row.document_id, arr);
  }

  let totalActiveSeconds = 0;
  let studiedPages = 0;
  let unvisitedPages = 0;
  let progressSum = 0;
  const revisionPages: Array<{ documentId: string; documentTitle: string; pageNumber: number; status: string; quizScore: number | null }> = [];

  const documentsBreakdown = (docs || []).map((doc) => {
    const docProgress = byDoc.get(doc.id) || [];
    const summary = summarizeDocumentProgress(doc.id, doc.page_count || 0, docProgress);
    totalActiveSeconds += summary.totalActiveSeconds;
    studiedPages += summary.studiedPages + summary.reviewedPages;
    unvisitedPages += summary.notVisitedPages;
    progressSum += summary.completionPercent;

    for (const p of summary.pagesNeedingRevision) {
      const rec = docProgress.find((r) => r.page_number === p);
      revisionPages.push({
        documentId: doc.id,
        documentTitle: doc.title,
        pageNumber: p,
        status: rec?.status || "partially_studied",
        quizScore: rec?.quiz_score ?? null,
      });
    }

    return {
      documentId: doc.id,
      title: doc.title,
      totalPages: doc.page_count || 0,
      completionPercent: summary.completionPercent,
      studiedPages: summary.studiedPages + summary.reviewedPages,
      notVisitedPages: summary.notVisitedPages,
      activeSeconds: summary.totalActiveSeconds,
      avgMasteryScore: summary.avgMasteryScore,
      pages: docProgress
        .sort((a, b) => a.page_number - b.page_number)
        .map((p) => ({
          pageNumber: p.page_number,
          status: p.manual_status_override ?? p.status,
          overallScore: p.overall_score,
          quizScore: p.quiz_score,
        })),
    };
  });

  const questionsAsked = (activities || []).filter((a) => a.event_type === "question_asked").length;
  const quizAccuracy =
    attempts && attempts.length > 0
      ? Math.round(
          attempts.reduce((sum, a) => sum + (Number(a.score_percent) || 0), 0) / attempts.length
        )
      : 0;

  const weeklyActivity: WeeklyAnalyticsPoint[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", { weekday: "short" });
    const daySessions = (sessions || []).filter((s) => String(s.started_at).startsWith(key));
    const daySecs = daySessions.reduce((sum, s) => sum + (Number(s.active_seconds) || 0), 0);
    const dayPages = new Set<number>();
    for (const s of daySessions) {
      for (const p of (s.pages_visited || []) as number[]) dayPages.add(p);
    }
    const dayQs = (activities || []).filter(
      (a) => a.event_type === "question_asked" && String(a.created_at).startsWith(key)
    ).length;

    weeklyActivity.push({
      date: key,
      label,
      studyMinutes: Math.round(daySecs / 60),
      pagesStudied: dayPages.size,
      questionsAsked: dayQs,
    });
  }

  return NextResponse.json({
    configured: true,
    overallProgress: documentsBreakdown.length > 0 ? Math.round(progressSum / documentsBreakdown.length) : 0,
    totalActiveSeconds,
    studiedPages,
    unvisitedPages,
    questionsAsked,
    quizAccuracy,
    weeklyActivity,
    documentsBreakdown,
    revisionPages: revisionPages.slice(0, 24),
  });
}
