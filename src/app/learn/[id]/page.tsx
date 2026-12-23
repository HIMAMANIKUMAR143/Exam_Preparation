"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Bookmark,
  Sparkles,
  Send,
  Search,
  List,
  Layers,
  BookOpen,
  Lightbulb,
  FileCheck2,
  GraduationCap,
  Highlighter,
  Loader2,
  CheckCircle2,
  Clock,
  PanelLeft,
  PanelRight,
} from "lucide-react";
import { ThemeToggle } from "@/components/landing/ThemeToggle";
import { PdfCanvasViewer } from "@/components/pdf-viewer/PdfCanvasViewer";
import { Button } from "@/components/ui/button";
import { useActiveStudyTime } from "@/hooks/useActiveStudyTime";
import { usePageTracking } from "@/hooks/usePageTracking";
import { useSessionPersistence } from "@/hooks/useSessionPersistence";
import { STATUS_META, summarizeDocumentProgress } from "@/lib/progress/engine";
import { cn, formatDuration } from "@/lib/utils";
import type { Bookmark as BookmarkType, DocumentPage, Highlight, StudyDocument } from "@/types/document";
import type { AiActionType, ChatMessage, Conversation, Quiz } from "@/types/conversation";
import type { PageLearningStatus, PageProgressRecord } from "@/types/progress";

const QUICK_ACTIONS: Array<{ type: AiActionType; label: string; prompt: string; icon: typeof Sparkles }> = [
  { type: "explain_page", label: "Explain page", prompt: "Explain the current page clearly step-by-step.", icon: Sparkles },
  { type: "simplify", label: "Simplify", prompt: "Simplify the key technical concepts on this page.", icon: BookOpen },
  { type: "examples", label: "Examples", prompt: "Give worked examples illustrating this page.", icon: Lightbulb },
  { type: "summary", label: "Summary", prompt: "Summarize the key points on this page.", icon: List },
  { type: "revision_notes", label: "Revision notes", prompt: "Generate concise exam revision notes for this page.", icon: FileCheck2 },
];

export default function LearnWorkspacePage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const documentId = String(params.id || "");
  const initialPageParam = Number(searchParams.get("page")) || 0;

  const [doc, setDoc] = useState<StudyDocument | null>(null);
  const [pages, setPages] = useState<DocumentPage[]>([]);
  const [progressList, setProgressList] = useState<PageProgressRecord[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkType[]>([]);
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizResult, setQuizResult] = useState<{ scorePercent: number; correctCount: number; totalCount: number } | null>(null);

  const [pageNumber, setPageNumber] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [leftTab, setLeftTab] = useState<"pages" | "toc" | "search">("pages");
  const [searchQuery, setSearchQuery] = useState("");
  const [showLeft, setShowLeft] = useState(true);
  const [showRight, setShowRight] = useState(true);

  const [promptInput, setPromptInput] = useState("");
  const [selectedText, setSelectedText] = useState<string | null>(null);
  const [chatBusy, setChatBusy] = useState(false);
  const [quizBusy, setQuizBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const viewerRef = useRef<HTMLDivElement>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`/api/documents/${documentId}`, { cache: "no-store" });
        const json = await res.json();
        if (!res.ok) {
          if (active) setError(json.error || "Unable to load document.");
          return;
        }
        if (!active) return;
        setDoc(json.document);
        setPages(json.pages || []);
        setProgressList(json.progress || []);
        setBookmarks(json.bookmarks || []);
        setHighlights(json.highlights || []);
        setConversation(json.conversation);
        setMessages(json.messages || []);
        setTotalPages(json.document.page_count || json.pages?.length || 1);
        setPageNumber(
          initialPageParam > 0
            ? initialPageParam
            : json.document.last_page_number || 1
        );
        if (json.quizzes?.length > 0) {
          setActiveQuiz(json.quizzes[0]);
        }
      } catch {
        if (active) setError("Network error while loading workspace.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [documentId, initialPageParam]);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, chatBusy]);

  const handleProgressUpdate = useCallback((record: PageProgressRecord) => {
    setProgressList((prev) => {
      const idx = prev.findIndex((p) => p.page_number === record.page_number);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = record;
        return next;
      }
      return [...prev, record];
    });
  }, []);

  const { addActiveSecond, updateManualStatus } = usePageTracking({
    documentId,
    pageNumber,
    enabled: Boolean(doc),
    onProgressUpdated: handleProgressUpdate,
  });

  const { addSessionSecond } = useSessionPersistence({
    documentId,
    pageNumber,
    conversationId: conversation?.id ?? null,
    enabled: Boolean(doc),
  });

  const { sessionSeconds, isTracking } = useActiveStudyTime({
    enabled: Boolean(doc),
    onTick: (d) => {
      addActiveSecond(d);
      addSessionSecond(d);
    },
  });

  const progressMap = useMemo(() => {
    const map = new Map<number, PageProgressRecord>();
    for (const r of progressList) map.set(r.page_number, r);
    return map;
  }, [progressList]);

  const summary = useMemo(
    () => summarizeDocumentProgress(documentId, totalPages, progressList),
    [documentId, totalPages, progressList]
  );

  const currentPageContent = pages.find((p) => p.page_number === pageNumber)?.text_content || "";
  const currentProgress = progressMap.get(pageNumber);
  const currentStatus: PageLearningStatus =
    currentProgress?.manual_status_override ?? currentProgress?.status ?? "not_visited";
  const isBookmarked = bookmarks.some((b) => b.page_number === pageNumber);

  const searchHits = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return pages
      .filter((p) => p.text_content.toLowerCase().includes(q))
      .slice(0, 25)
      .map((p) => {
        const idx = p.text_content.toLowerCase().indexOf(q);
        const excerpt = p.text_content.slice(Math.max(0, idx - 32), idx + q.length + 60);
        return { pageNumber: p.page_number, excerpt };
      });
  }, [pages, searchQuery]);

  async function sendChat(prompt: string, actionType: AiActionType = "question", sel?: string) {
    if (!doc || !conversation || !prompt.trim() || chatBusy) return;
    setChatBusy(true);
    setPromptInput("");
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentId: doc.id,
          conversationId: conversation.id,
          prompt: prompt.trim(),
          actionType,
          currentPage: pageNumber,
          selectedText: sel,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        setMessages((prev) => [
          ...prev,
          ...(json.userMessage ? [json.userMessage] : []),
          ...(json.assistantMessage ? [json.assistantMessage] : []),
        ]);
        if (sel) setSelectedText(null);
      }
    } finally {
      setChatBusy(false);
    }
  }

  async function toggleBookmark() {
    if (!doc) return;
    const res = await fetch("/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "bookmark_toggle",
        documentId: doc.id,
        pageNumber,
        label: `Page ${pageNumber}`,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.added) {
        setBookmarks((prev) => [
          ...prev,
          {
            id: `bm-${Date.now()}`,
            user_id: doc.user_id,
            document_id: doc.id,
            page_number: pageNumber,
            label: `Page ${pageNumber}`,
            created_at: new Date().toISOString(),
          },
        ]);
      } else {
        setBookmarks((prev) => prev.filter((b) => b.page_number !== pageNumber));
      }
    }
  }

  async function saveHighlight() {
    if (!doc || !selectedText) return;
    const res = await fetch("/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "highlight_add",
        documentId: doc.id,
        pageNumber,
        selectedText,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.highlight) setHighlights((prev) => [data.highlight, ...prev]);
      setSelectedText(null);
    }
  }

  async function handleGenerateQuiz() {
    if (!doc || quizBusy) return;
    setQuizBusy(true);
    setQuizResult(null);
    setQuizAnswers({});
    try {
      const res = await fetch("/api/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentId: doc.id, pageNumber }),
      });
      const json = await res.json();
      if (res.ok && json.quiz) {
        setActiveQuiz(json.quiz);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `sys-${Date.now()}`,
            conversation_id: conversation?.id || "",
            document_id: doc.id,
            role: "assistant",
            content: json.error || "Quiz generation requires OPENAI_API_KEY configured on the server.",
            citations: [],
            created_at: new Date().toISOString(),
          },
        ]);
      }
    } finally {
      setQuizBusy(false);
    }
  }

  async function handleSubmitQuiz() {
    if (!activeQuiz) return;
    const res = await fetch("/api/quiz", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quizId: activeQuiz.id, answers: quizAnswers }),
    });
    const json = await res.json();
    if (res.ok) {
      setQuizResult({
        scorePercent: json.scorePercent,
        correctCount: json.correctCount,
        totalCount: json.totalCount,
      });
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center text-[var(--fg-muted)]">
        <Loader2 className="h-5 w-5 animate-spin mr-2" />
        Loading StudyAI workspace…
      </div>
    );
  }

  if (error || !doc) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex flex-col items-center justify-center px-6 text-center">
        <p className="font-display text-2xl font-bold text-[var(--fg)]">Document unavailable</p>
        <p className="mt-2 text-sm text-[var(--fg-secondary)]">{error || "Could not find this PDF."}</p>
        <Link href="/dashboard" className="mt-6">
          <Button>Back to Dashboard</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="h-screen bg-[var(--bg)] text-[var(--fg)] flex flex-col overflow-hidden">
      {/* Top workspace toolbar */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-3 sm:px-4">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            href="/dashboard"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg hover:bg-[var(--surface-muted)] text-[var(--fg-secondary)]"
            title="Back to dashboard"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => setShowLeft((v) => !v)}
            className="hidden lg:flex h-8 w-8 items-center justify-center rounded-lg hover:bg-[var(--surface-muted)] text-[var(--fg-secondary)] cursor-pointer"
            title="Toggle sidebar"
          >
            <PanelLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0 pl-1">
            <h1 className="truncate text-sm font-semibold text-[var(--fg)]">{doc.title}</h1>
            <p className="text-[11px] text-[var(--fg-muted)]">
              {summary.completionPercent}% complete · {summary.studiedPages + summary.reviewedPages}/{totalPages} studied
            </p>
          </div>
        </div>

        {/* Page navigation + active timer */}
        <div className="hidden md:flex items-center gap-2">
          <button
            type="button"
            disabled={pageNumber <= 1}
            onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
            className="p-1.5 rounded-lg hover:bg-[var(--surface-muted)] disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="font-mono text-xs text-[var(--fg)] min-w-[74px] text-center">
            {pageNumber} / {totalPages}
          </span>
          <button
            type="button"
            disabled={pageNumber >= totalPages}
            onClick={() => setPageNumber((p) => Math.min(totalPages, p + 1))}
            className="p-1.5 rounded-lg hover:bg-[var(--surface-muted)] disabled:opacity-40 cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <div className="mx-2 h-4 w-px bg-[var(--border)]" />

          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
            className="p-1.5 rounded-lg hover:bg-[var(--surface-muted)] cursor-pointer"
            title="Zoom out"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="font-mono text-[11px] text-[var(--fg-muted)] w-10 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
            className="p-1.5 rounded-lg hover:bg-[var(--surface-muted)] cursor-pointer"
            title="Zoom in"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => viewerRef.current?.requestFullscreen?.()}
            className="p-1.5 rounded-lg hover:bg-[var(--surface-muted)] cursor-pointer"
            title="Fullscreen"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div
            title={isTracking ? "Counting active study time" : "Paused while idle or unfocused"}
            className={cn(
              "hidden sm:inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-mono border",
              isTracking
                ? "border-[var(--success)]/30 bg-[var(--success-soft)] text-[var(--success)]"
                : "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--fg-muted)]"
            )}
          >
            <Clock className="h-3 w-3" />
            {formatDuration(sessionSeconds)}
          </div>

          <button
            type="button"
            onClick={toggleBookmark}
            title={isBookmarked ? "Remove bookmark" : "Bookmark this page"}
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer",
              isBookmarked
                ? "border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]"
                : "border-[var(--border)] text-[var(--fg-secondary)] hover:bg-[var(--surface-muted)]"
            )}
          >
            <Bookmark className="h-4 w-4" fill={isBookmarked ? "currentColor" : "none"} />
          </button>

          <ThemeToggle className="h-8 w-8" />

          <button
            type="button"
            onClick={() => setShowRight((v) => !v)}
            className="hidden lg:flex h-8 w-8 items-center justify-center rounded-lg hover:bg-[var(--surface-muted)] text-[var(--fg-secondary)] cursor-pointer"
            title="Toggle AI tutor"
          >
            <PanelRight className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Three-panel body */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* LEFT PANEL: Thumbnails, TOC, Search, Completion dots */}
        {showLeft && (
          <aside className="hidden lg:flex w-[240px] shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface)]">
            <div className="grid grid-cols-3 border-b border-[var(--border)] p-1.5 gap-1">
              {[
                { key: "pages", label: "Pages", icon: Layers },
                { key: "toc", label: "Outline", icon: List },
                { key: "search", label: "Search", icon: Search },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setLeftTab(t.key as "pages" | "toc" | "search")}
                    className={cn(
                      "flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-medium cursor-pointer",
                      leftTab === t.key
                        ? "bg-[var(--surface-muted)] text-[var(--fg)]"
                        : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                    )}
                  >
                    <Icon className="h-3 w-3" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
              {leftTab === "pages" &&
                Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
                  const rec = progressMap.get(p);
                  const st = rec?.manual_status_override ?? rec?.status ?? "not_visited";
                  const meta = STATUS_META[st];
                  const active = p === pageNumber;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPageNumber(p)}
                      className={cn(
                        "w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer border",
                        active
                          ? "border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--fg)]"
                          : "border-transparent hover:bg-[var(--surface-muted)] text-[var(--fg-secondary)]"
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: meta.dotColor }}
                        />
                        <div className="min-w-0">
                          <p className="font-mono text-xs font-medium">Page {p}</p>
                          <p className="text-[10px] text-[var(--fg-muted)] truncate">
                            {meta.shortLabel}
                            {rec?.active_reading_seconds ? ` · ${formatDuration(rec.active_reading_seconds)}` : ""}
                          </p>
                        </div>
                      </div>
                      {bookmarks.some((b) => b.page_number === p) && (
                        <Bookmark className="h-3 w-3 text-[var(--accent)] shrink-0" fill="currentColor" />
                      )}
                    </button>
                  );
                })}

              {leftTab === "toc" &&
                (doc.toc_json && doc.toc_json.length > 0 ? (
                  doc.toc_json.map((entry, idx) => (
                    <button
                      key={`${entry.pageNumber}-${idx}`}
                      type="button"
                      onClick={() => setPageNumber(entry.pageNumber)}
                      className="w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-[var(--fg-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)] cursor-pointer"
                    >
                      <span className="truncate">{entry.title}</span>
                      <span className="font-mono text-[10px] text-[var(--fg-muted)]">
                        {entry.pageNumber}
                      </span>
                    </button>
                  ))
                ) : (
                  <p className="px-2 py-6 text-center text-xs text-[var(--fg-muted)]">
                    No headings detected in this PDF.
                  </p>
                ))}

              {leftTab === "search" && (
                <div className="space-y-3">
                  <input
                    type="search"
                    placeholder="Search document text…"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] px-3 text-xs focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
                  />
                  {searchHits.map((hit) => (
                    <button
                      key={hit.pageNumber}
                      type="button"
                      onClick={() => setPageNumber(hit.pageNumber)}
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-2.5 text-left hover:border-[var(--accent)]/40 cursor-pointer"
                    >
                      <p className="font-mono text-[10px] font-semibold text-[var(--accent)]">
                        Page {hit.pageNumber}
                      </p>
                      <p className="mt-1 text-[11px] text-[var(--fg-secondary)] line-clamp-2">
                        …{hit.excerpt}…
                      </p>
                    </button>
                  ))}
                  {searchQuery && searchHits.length === 0 && (
                    <p className="text-center text-xs text-[var(--fg-muted)] py-4">No matches found.</p>
                  )}
                </div>
              )}
            </div>
          </aside>
        )}

        {/* CENTER PANEL: PDF Viewer */}
        <section
          ref={viewerRef}
          className="relative flex-1 min-w-0 overflow-y-auto bg-[var(--bg-subtle)] p-4 sm:p-6 flex flex-col items-center gap-4"
        >
          {/* Current page status & manual override control */}
          <div className="w-full max-w-3xl flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs">
            <div className="flex items-center gap-2">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: STATUS_META[currentStatus].dotColor }}
              />
              <span className="font-medium text-[var(--fg)]">
                Page {pageNumber}: {STATUS_META[currentStatus].label}
              </span>
              <span className="hidden sm:inline text-[var(--fg-muted)]">
                · {currentProgress?.overall_score ?? 0}% score
              </span>
            </div>
            <select
              aria-label="Manual page status override"
              value={currentProgress?.manual_status_override ?? ""}
              onChange={(e) =>
                updateManualStatus((e.target.value || null) as PageLearningStatus | null)
              }
              className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] px-2 py-1 text-[11px] text-[var(--fg)] cursor-pointer"
            >
              <option value="">Auto status ({STATUS_META[currentStatus].shortLabel})</option>
              <option value="reading">Mark Reading</option>
              <option value="partially_studied">Mark Partially studied</option>
              <option value="studied">Mark Studied</option>
              <option value="reviewed">Mark Reviewed</option>
            </select>
          </div>

          {/* Selection quick action bar */}
          {selectedText && (
            <div className="w-full max-w-3xl flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-4 py-2.5 text-xs">
              <p className="truncate max-w-md text-[var(--fg)]">
                Selected: &ldquo;{selectedText.slice(0, 90)}…&rdquo;
              </p>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="secondary" onClick={saveHighlight} className="h-7 gap-1">
                  <Highlighter className="h-3 w-3" />
                  Highlight
                </Button>
                <Button
                  size="sm"
                  variant="accent"
                  onClick={() =>
                    sendChat(
                      `Explain this selected passage from page ${pageNumber}.`,
                      "explain_selection",
                      selectedText
                    )
                  }
                  className="h-7 gap-1"
                >
                  <Sparkles className="h-3 w-3" />
                  Explain with AI
                </Button>
              </div>
            </div>
          )}

          <PdfCanvasViewer
            fileUrl={doc.signed_url || null}
            pageNumber={pageNumber}
            zoom={zoom}
            fallbackText={currentPageContent}
            onDocumentLoaded={(num) => setTotalPages(num)}
            onTextSelected={(txt) => setSelectedText(txt)}
          />

          {/* Saved highlights on current page */}
          {highlights.filter((h) => h.page_number === pageNumber).length > 0 && (
            <div className="w-full max-w-3xl rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <p className="text-xs font-semibold text-[var(--fg)] mb-2">
                Highlights on page {pageNumber}
              </p>
              <div className="space-y-2">
                {highlights
                  .filter((h) => h.page_number === pageNumber)
                  .map((h) => (
                    <blockquote
                      key={h.id}
                      className="border-l-2 border-[var(--accent)] pl-3 text-xs text-[var(--fg-secondary)]"
                    >
                      {h.selected_text}
                    </blockquote>
                  ))}
              </div>
            </div>
          )}
        </section>

        {/* RIGHT PANEL: Grounded AI Tutor & Quizzes */}
        {showRight && (
          <aside className="flex w-full sm:w-[360px] xl:w-[400px] shrink-0 flex-col border-l border-[var(--border)] bg-[var(--surface)]">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
                <span className="text-sm font-semibold text-[var(--fg)]">AI Learning Tutor</span>
              </div>
              <button
                type="button"
                disabled={quizBusy}
                onClick={handleGenerateQuiz}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--fg-secondary)] hover:text-[var(--accent)] hover:border-[var(--accent)]/40 cursor-pointer"
              >
                {quizBusy ? <Loader2 className="h-3 w-3 animate-spin" /> : <GraduationCap className="h-3 w-3" />}
                Quiz me
              </button>
            </div>

            {/* Quick action chips */}
            <div className="flex gap-1.5 overflow-x-auto px-4 py-2.5 border-b border-[var(--border)]">
              {QUICK_ACTIONS.map((a) => {
                const Icon = a.icon;
                return (
                  <button
                    key={a.type}
                    type="button"
                    disabled={chatBusy}
                    onClick={() => sendChat(a.prompt, a.type)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:border-[var(--border-strong)] cursor-pointer"
                  >
                    <Icon className="h-3 w-3" />
                    {a.label}
                  </button>
                );
              })}
            </div>

            {/* Conversation + active quiz */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
              {messages.length === 0 && !activeQuiz && (
                <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--bg-subtle)] p-5 text-center">
                  <Sparkles className="h-5 w-5 text-[var(--accent)] mx-auto mb-2" />
                  <p className="text-sm font-medium text-[var(--fg)]">Ask anything about this PDF</p>
                  <p className="mt-1 text-xs text-[var(--fg-muted)] leading-relaxed">
                    Answers retrieve relevant chunks from your document and cite exact source pages so you can jump straight to them.
                  </p>
                </div>
              )}

              {activeQuiz && (
                <div className="rounded-2xl border border-[var(--accent)]/30 bg-[var(--bg-subtle)] p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-[var(--fg)]">{activeQuiz.title}</p>
                    <button
                      type="button"
                      onClick={() => setActiveQuiz(null)}
                      className="text-[11px] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                    >
                      Close
                    </button>
                  </div>

                  {activeQuiz.questions.map((q, qi) => (
                    <div key={q.id} className="space-y-1.5">
                      <p className="text-xs font-medium text-[var(--fg)]">
                        {qi + 1}. {q.question}{" "}
                        <button
                          type="button"
                          onClick={() => setPageNumber(q.pageNumber)}
                          className="font-mono text-[10px] text-[var(--accent)] hover:underline cursor-pointer"
                        >
                          (p.{q.pageNumber})
                        </button>
                      </p>
                      <div className="space-y-1">
                        {q.options.map((opt, oi) => {
                          const picked = quizAnswers[q.id] === oi;
                          return (
                            <button
                              key={oi}
                              type="button"
                              onClick={() =>
                                setQuizAnswers((prev) => ({ ...prev, [q.id]: oi }))
                              }
                              className={cn(
                                "w-full rounded-lg border px-2.5 py-1.5 text-left text-[11px] transition-colors cursor-pointer",
                                picked
                                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg)]"
                                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)]"
                              )}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                  {quizResult ? (
                    <div className="flex items-center gap-2 rounded-xl bg-[var(--success-soft)] px-3 py-2 text-xs font-medium text-[var(--success)]">
                      <CheckCircle2 className="h-4 w-4" />
                      Score: {quizResult.scorePercent}% ({quizResult.correctCount}/{quizResult.totalCount})
                    </div>
                  ) : (
                    <Button size="sm" variant="accent" className="w-full" onClick={handleSubmitQuiz}>
                      Submit Quiz &amp; Update Mastery
                    </Button>
                  )}
                </div>
              )}

              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn("flex flex-col", msg.role === "user" ? "items-end" : "items-start")}
                >
                  <div
                    className={cn(
                      "max-w-[92%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-wrap",
                      msg.role === "user"
                        ? "bg-[var(--fg)] text-[var(--bg)] rounded-br-sm"
                        : "bg-[var(--bg-subtle)] border border-[var(--border)] text-[var(--fg-secondary)] rounded-bl-sm"
                    )}
                  >
                    {msg.content}
                    {msg.citations && msg.citations.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5 pt-2 border-t border-[var(--border)]">
                        {msg.citations.map((c) => (
                          <button
                            key={c.pageNumber}
                            type="button"
                            onClick={() => setPageNumber(c.pageNumber)}
                            className="inline-flex items-center gap-1 rounded-md bg-[var(--surface)] border border-[var(--border)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--accent)] hover:border-[var(--accent)] cursor-pointer"
                          >
                            <BookOpen className="h-2.5 w-2.5" />
                            Page {c.pageNumber}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {chatBusy && (
                <div className="flex items-center gap-2 text-xs text-[var(--fg-muted)]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
                  Retrieving PDF context &amp; writing explanation…
                </div>
              )}
              <div ref={chatBottomRef} />
            </div>

            {/* Chat input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendChat(promptInput, "question");
              }}
              className="border-t border-[var(--border)] p-3"
            >
              <div className="flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 py-1.5">
                <input
                  type="text"
                  value={promptInput}
                  onChange={(e) => setPromptInput(e.target.value)}
                  placeholder={`Ask about page ${pageNumber}…`}
                  className="flex-1 bg-transparent text-xs text-[var(--fg)] placeholder:text-[var(--fg-muted)] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!promptInput.trim() || chatBusy}
                  aria-label="Send message"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-white disabled:opacity-40 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>
          </aside>
        )}
      </div>
    </div>
  );
}
