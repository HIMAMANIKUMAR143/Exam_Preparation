import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { calculatePageProgress } from "@/lib/progress/engine";
import type { PageLearningStatus } from "@/types/progress";

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured." }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const action = String(body.action || "heartbeat");
  const documentId = String(body.documentId || "");
  const pageNumber = Math.max(1, Number(body.pageNumber) || 1);

  if (!documentId) {
    return NextResponse.json({ error: "documentId required." }, { status: 400 });
  }

  if (action === "bookmark_toggle") {
    const { data: existingBm } = await supabase
      .from("bookmarks")
      .select("id")
      .eq("document_id", documentId)
      .eq("user_id", user.id)
      .eq("page_number", pageNumber)
      .maybeSingle();

    let added = false;
    if (existingBm) {
      await supabase.from("bookmarks").delete().eq("id", existingBm.id);
    } else {
      await supabase.from("bookmarks").insert({
        user_id: user.id,
        document_id: documentId,
        page_number: pageNumber,
        label: String(body.label || `Page ${pageNumber}`),
      });
      added = true;
      await supabase.from("activity_events").insert({
        user_id: user.id,
        document_id: documentId,
        page_number: pageNumber,
        event_type: "bookmark_added",
        metadata: { label: body.label || `Page ${pageNumber}` },
      });
    }

    const { count } = await supabase
      .from("bookmarks")
      .select("*", { count: "exact", head: true })
      .eq("document_id", documentId)
      .eq("user_id", user.id)
      .eq("page_number", pageNumber);

    await updatePageProgressRow(supabase, user.id, documentId, pageNumber, {
      bookmarks_count: count || 0,
    });

    return NextResponse.json({ added, bookmarksCount: count || 0 });
  }

  if (action === "highlight_add") {
    const selectedText = String(body.selectedText || "").trim();
    if (!selectedText) {
      return NextResponse.json({ error: "selectedText required." }, { status: 400 });
    }
    const { data: highlight } = await supabase
      .from("highlights")
      .insert({
        user_id: user.id,
        document_id: documentId,
        page_number: pageNumber,
        selected_text: selectedText,
        color: String(body.color || "#7c3aed"),
        note: body.note ? String(body.note) : null,
      })
      .select()
      .single();

    const { count } = await supabase
      .from("highlights")
      .select("*", { count: "exact", head: true })
      .eq("document_id", documentId)
      .eq("user_id", user.id)
      .eq("page_number", pageNumber);

    await updatePageProgressRow(supabase, user.id, documentId, pageNumber, {
      highlights_count: count || 0,
    });

    await supabase.from("activity_events").insert({
      user_id: user.id,
      document_id: documentId,
      page_number: pageNumber,
      event_type: "highlight_added",
      metadata: { excerpt: selectedText.slice(0, 100) },
    });

    return NextResponse.json({ highlight });
  }

  // Default: page visit / active reading heartbeat / manual status override
  const deltaSeconds = Math.min(120, Math.max(0, Number(body.deltaSeconds) || 0));
  const isVisit = Boolean(body.isVisit);
  const scrollRatio =
    body.scrollRatio !== undefined
      ? Math.min(1, Math.max(0, Number(body.scrollRatio)))
      : undefined;
  const manualStatus =
    body.manualStatus !== undefined
      ? (body.manualStatus as PageLearningStatus | null)
      : undefined;

  const updated = await updatePageProgressRow(supabase, user.id, documentId, pageNumber, {
    deltaSeconds,
    isVisit,
    scrollRatio,
    manualStatus,
  });

  if (isVisit) {
    await supabase.from("activity_events").insert({
      user_id: user.id,
      document_id: documentId,
      page_number: pageNumber,
      event_type: "page_view",
      metadata: {},
    });
  } else if (manualStatus) {
    await supabase.from("activity_events").insert({
      user_id: user.id,
      document_id: documentId,
      page_number: pageNumber,
      event_type: manualStatus === "reviewed" ? "review_completed" : "status_updated",
      metadata: { status: manualStatus },
    });
  }

  // Persist document last page for instant session restoration
  await supabase
    .from("documents")
    .update({ last_page_number: pageNumber, last_opened_at: new Date().toISOString() })
    .eq("id", documentId)
    .eq("user_id", user.id);

  return NextResponse.json({ progress: updated });
}

async function updatePageProgressRow(
  supabase: NonNullable<Awaited<ReturnType<typeof createServerSupabaseClient>>>,
  userId: string,
  documentId: string,
  pageNumber: number,
  patch: {
    deltaSeconds?: number;
    isVisit?: boolean;
    scrollRatio?: number;
    manualStatus?: PageLearningStatus | null;
    bookmarks_count?: number;
    highlights_count?: number;
  }
) {
  const { data: existing } = await supabase
    .from("page_progress")
    .select("*")
    .eq("document_id", documentId)
    .eq("page_number", pageNumber)
    .eq("user_id", userId)
    .maybeSingle();

  const activeSeconds = (existing?.active_reading_seconds || 0) + (patch.deltaSeconds || 0);
  const visitCount = (existing?.visit_count || 0) + (patch.isVisit ? 1 : 0);
  const scrollRatio = Math.max(existing?.scroll_ratio || 0, patch.scrollRatio ?? 0);
  const bookmarksCount =
    patch.bookmarks_count !== undefined
      ? patch.bookmarks_count
      : existing?.bookmarks_count || 0;
  const highlightsCount =
    patch.highlights_count !== undefined
      ? patch.highlights_count
      : existing?.highlights_count || 0;
  const manualOverride =
    patch.manualStatus !== undefined
      ? patch.manualStatus
      : existing?.manual_status_override ?? null;

  const breakdown = calculatePageProgress({
    active_reading_seconds: activeSeconds,
    visit_count: Math.max(1, visitCount),
    questions_count: existing?.questions_count || 0,
    explanations_count: existing?.explanations_count || 0,
    bookmarks_count: bookmarksCount,
    highlights_count: highlightsCount,
    quiz_score: existing?.quiz_score ?? null,
    scroll_ratio: scrollRatio,
    manual_status_override: manualOverride,
  });

  const now = new Date().toISOString();
  const { data: saved } = await supabase
    .from("page_progress")
    .upsert(
      {
        document_id: documentId,
        user_id: userId,
        page_number: pageNumber,
        status: breakdown.recommendedStatus,
        manual_status_override: manualOverride,
        active_reading_seconds: activeSeconds,
        visit_count: Math.max(1, visitCount),
        bookmarks_count: bookmarksCount,
        highlights_count: highlightsCount,
        scroll_ratio: scrollRatio,
        engagement_score: breakdown.engagementScore,
        mastery_score: breakdown.masteryScore,
        overall_score: breakdown.overallScore,
        first_visited_at: existing?.first_visited_at || now,
        last_visited_at: now,
        updated_at: now,
      },
      { onConflict: "document_id,page_number" }
    )
    .select()
    .single();

  return saved;
}
