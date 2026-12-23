import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured." }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const sessionId = body.sessionId ? String(body.sessionId) : null;
  const documentId = body.documentId ? String(body.documentId) : null;
  const pageNumber = Math.max(1, Number(body.pageNumber) || 1);
  const conversationId = body.conversationId ? String(body.conversationId) : null;
  const scrollPosition = Number(body.scrollPosition) || 0;
  const deltaSeconds = Math.min(120, Math.max(0, Number(body.deltaSeconds) || 0));
  const ending = Boolean(body.ending);

  const now = new Date().toISOString();

  // Persist restoration anchor on user's profile
  await supabase
    .from("profiles")
    .update({
      last_document_id: documentId,
      last_page_number: pageNumber,
      last_conversation_id: conversationId,
      last_scroll_position: scrollPosition,
      last_active_at: now,
      updated_at: now,
    })
    .eq("id", user.id);

  if (sessionId) {
    const { data: existing } = await supabase
      .from("study_sessions")
      .select("active_seconds, pages_visited")
      .eq("id", sessionId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (existing) {
      const pagesSet = new Set<number>([...((existing.pages_visited || []) as number[]), pageNumber]);
      await supabase
        .from("study_sessions")
        .update({
          active_seconds: (existing.active_seconds || 0) + deltaSeconds,
          pages_visited: Array.from(pagesSet),
          last_heartbeat_at: now,
          ended_at: ending ? now : null,
          is_active: !ending,
        })
        .eq("id", sessionId);

      return NextResponse.json({ sessionId, savedAt: now });
    }
  }

  const { data: created } = await supabase
    .from("study_sessions")
    .insert({
      user_id: user.id,
      document_id: documentId,
      active_seconds: deltaSeconds,
      pages_visited: [pageNumber],
      last_heartbeat_at: now,
      is_active: !ending,
    })
    .select("id")
    .single();

  return NextResponse.json({ sessionId: created?.id || null, savedAt: now });
}
