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
      user: null,
      documents: [],
      recentActivity: [],
      weeklyAnalytics: [],
      sessionRestore: null,
      totals: {
        documentsCount: 0,
        completedDocuments: 0,
        totalActiveSeconds: 0,
        overallProgress: 0,
      },
    });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [{ data: profile }, { data: docs }, { data: progressRows }, { data: activities }, { data: sessions }] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase
        .from("documents")
        .select("*")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false }),
      supabase.from("page_progress").select("*").eq("user_id", user.id),
      supabase
        .from("activity_events")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(12),
      supabase
        .from("study_sessions")
        .select("*")
        .eq("user_id", user.id)
        .gte("started_at", new Date(Date.now() - 7 * 86400000).toISOString()),
    ]);

  const progressByDoc = new Map<string, PageProgressRecord[]>();
  for (const row of (progressRows || []) as PageProgressRecord[]) {
    const arr = progressByDoc.get(row.document_id) || [];
    arr.push(row);
    progressByDoc.set(row.document_id, arr);
  }

  let completedDocuments = 0;
  let totalActiveSeconds = 0;
  let progressSum = 0;

  const enrichedDocs = (docs || []).map((doc) => {
    const summary = summarizeDocumentProgress(
      doc.id,
      doc.page_count || 0,
      progressByDoc.get(doc.id) || []
    );
    if (summary.completionPercent >= 90 && doc.page_count > 0) {
      completedDocuments++;
    }
    totalActiveSeconds += summary.totalActiveSeconds;
    progressSum += summary.completionPercent;
    return {
      ...doc,
      completion_percent: summary.completionPercent,
      studied_pages: summary.studiedPages + summary.reviewedPages,
      active_study_seconds: summary.totalActiveSeconds,
    };
  });

  const overallProgress =
    enrichedDocs.length > 0 ? Math.round(progressSum / enrichedDocs.length) : 0;

  // Build 7-day real weekly analytics series
  const weeklyAnalytics: WeeklyAnalyticsPoint[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", { weekday: "short" });

    const daySessions = (sessions || []).filter((s) =>
      String(s.started_at).startsWith(key)
    );
    const studySeconds = daySessions.reduce(
      (sum, s) => sum + (Number(s.active_seconds) || 0),
      0
    );
    const dayPages = new Set<number>();
    for (const s of daySessions) {
      for (const p of (s.pages_visited || []) as number[]) {
        dayPages.add(p);
      }
    }
    const questionsAsked = (activities || []).filter(
      (a) => a.event_type === "question_asked" && String(a.created_at).startsWith(key)
    ).length;

    weeklyAnalytics.push({
      date: key,
      label,
      studyMinutes: Math.round(studySeconds / 60),
      pagesStudied: dayPages.size,
      questionsAsked,
    });
  }

  const lastDoc = profile?.last_document_id
    ? enrichedDocs.find((d) => d.id === profile.last_document_id)
    : enrichedDocs[0] || null;

  const sessionRestore = lastDoc
    ? {
        lastDocumentId: lastDoc.id,
        lastDocumentTitle: lastDoc.title,
        lastPageNumber: profile?.last_page_number || lastDoc.last_page_number || 1,
        lastConversationId: profile?.last_conversation_id || null,
        lastScrollPosition: Number(profile?.last_scroll_position) || 0,
        lastActiveAt: profile?.last_active_at || lastDoc.last_opened_at || lastDoc.updated_at,
        completionPercent: lastDoc.completion_percent || 0,
      }
    : null;

  const docTitleMap = new Map(enrichedDocs.map((d) => [d.id, d.title]));
  const recentActivity = (activities || []).map((a) => ({
    ...a,
    document_title: a.document_id ? docTitleMap.get(a.document_id) || "Document" : null,
  }));

  return NextResponse.json({
    configured: true,
    user: {
      id: user.id,
      email: user.email,
      fullName: profile?.full_name || user.user_metadata?.full_name || user.email?.split("@")[0] || "Learner",
      themePreference: profile?.theme_preference || "system",
    },
    documents: enrichedDocs,
    recentActivity,
    weeklyAnalytics,
    sessionRestore,
    totals: {
      documentsCount: enrichedDocs.length,
      completedDocuments,
      totalActiveSeconds,
      overallProgress,
    },
  });
}
