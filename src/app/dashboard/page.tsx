"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FileUp,
  FileText,
  Clock,
  CheckCircle2,
  TrendingUp,
  ArrowRight,
  Search,
  Trash2,
  Pencil,
  BookOpen,
  Sparkles,
  Bookmark,
  AlertCircle,
  Loader2,
  Check,
  X,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { AppShell } from "@/components/dashboard/AppShell";
import { DocumentUploadModal } from "@/components/dashboard/DocumentUploadModal";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/card";
import { formatDuration, formatFileSize, formatRelativeTime } from "@/lib/utils";
import { getLocalSession } from "@/lib/auth/localAuth";
import type { StudyDocument } from "@/types/document";
import type { ActivityEvent, SessionRestoreState, WeeklyAnalyticsPoint } from "@/types/tracking";

interface DashboardPayload {
  configured: boolean;
  user: { id: string; email: string; fullName: string } | null;
  documents: StudyDocument[];
  recentActivity: ActivityEvent[];
  weeklyAnalytics: WeeklyAnalyticsPoint[];
  sessionRestore: SessionRestoreState | null;
  totals: {
    documentsCount: number;
    completedDocuments: number;
    totalActiveSeconds: number;
    overallProgress: number;
  };
}

const ACTIVITY_LABELS: Record<string, { label: string; icon: typeof BookOpen }> = {
  page_view: { label: "Viewed page", icon: BookOpen },
  question_asked: { label: "Asked AI tutor", icon: Sparkles },
  explanation_generated: { label: "Generated explanation", icon: Sparkles },
  bookmark_added: { label: "Bookmarked page", icon: Bookmark },
  highlight_added: { label: "Highlighted passage", icon: Pencil },
  quiz_completed: { label: "Completed quiz", icon: CheckCircle2 },
  status_updated: { label: "Updated progress", icon: TrendingUp },
  document_uploaded: { label: "Uploaded PDF", icon: FileUp },
  review_completed: { label: "Reviewed page", icon: CheckCircle2 },
};

export default function DashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [setupDismissed, setSetupDismissed] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await fetch("/api/documents", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/login?redirect=/dashboard");
        return;
      }
      const json = (await res.json()) as DashboardPayload;
      if (!json.configured && !json.user) {
        const local = getLocalSession();
        if (local) {
          json.user = {
            id: local.id,
            email: local.email,
            fullName: local.fullName,
          };
        }
      }
      setData(json);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function handleDelete(docId: string) {
    if (!window.confirm("Permanently delete this PDF and all associated progress and chats?")) {
      return;
    }
    const res = await fetch(`/api/documents/${docId}`, { method: "DELETE" });
    if (res.ok) {
      loadDashboard();
    }
  }

  async function handleRename(docId: string) {
    if (!editingTitle.trim()) return;
    const res = await fetch(`/api/documents/${docId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: editingTitle.trim() }),
    });
    if (res.ok) {
      setEditingId(null);
      loadDashboard();
    }
  }

  const filteredDocs = (data?.documents || []).filter((d) =>
    d.title.toLowerCase().includes(search.toLowerCase()) ||
    d.file_name.toLowerCase().includes(search.toLowerCase())
  );

  const restore = data?.sessionRestore;

  return (
    <AppShell userEmail={data?.user?.email}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.035em] text-[var(--fg)]">
            {data?.user?.fullName ? `Welcome, ${data.user.fullName.split(" ")[0]}` : "Your Dashboard"}
          </h1>
          <p className="mt-1.5 text-sm text-[var(--fg-secondary)]">
            Upload PDFs, resume reading sessions, and monitor your real study progress.
          </p>
        </div>
        <Button variant="accent" size="md" onClick={() => setUploadOpen(true)} className="w-fit gap-2">
          <FileUp className="h-4 w-4" />
          Upload PDF
        </Button>
      </div>

      {/* Cloud backend setup notice (dismissible, never fakes user data) */}
      {data && !data.configured && !setupDismissed && (
        <div className="mb-8 flex items-start justify-between gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 text-sm shadow-sm">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-[var(--accent)] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[var(--fg)]">Enable cloud PDF storage, Google sign-in &amp; AI tutoring</p>
              <p className="mt-1 text-xs text-[var(--fg-secondary)] leading-relaxed">
                Add <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code>, <code className="font-mono">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code>, <code className="font-mono">SUPABASE_SERVICE_ROLE_KEY</code>, and <code className="font-mono">OPENAI_API_KEY</code> in Vercel Project Settings → Environment Variables, then execute <code className="font-mono">supabase/schema.sql</code> in Supabase.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSetupDismissed(true)}
            aria-label="Dismiss setup notice"
            className="p-1 text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Automatic session restoration banner */}
      {restore && (
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl surface-card p-5 sm:p-6 border-l-4 border-l-[var(--accent)]">
          <div>
            <p className="text-xs font-medium text-[var(--accent)]">
              Welcome back! Continue where you left off.
            </p>
            <h2 className="mt-1 font-display text-lg font-semibold text-[var(--fg)]">
              {restore.lastDocumentTitle}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--fg-secondary)]">
              Page {restore.lastPageNumber} · {restore.completionPercent}% complete · Last studied {formatRelativeTime(restore.lastActiveAt)}
            </p>
          </div>
          <Link href={`/learn/${restore.lastDocumentId}?page=${restore.lastPageNumber}`}>
            <Button variant="default" className="gap-2">
              Continue Reading
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      )}

      {/* Overview KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        {[
          {
            label: "PDFs uploaded",
            value: loading ? "—" : String(data?.totals.documentsCount ?? 0),
            icon: FileText,
          },
          {
            label: "Active study time",
            value: loading ? "—" : formatDuration(data?.totals.totalActiveSeconds ?? 0),
            icon: Clock,
          },
          {
            label: "Completed documents",
            value: loading ? "—" : String(data?.totals.completedDocuments ?? 0),
            icon: CheckCircle2,
          },
          {
            label: "Overall progress",
            value: loading ? "—" : `${data?.totals.overallProgress ?? 0}%`,
            icon: TrendingUp,
          },
        ].map((metric) => {
          const Icon = metric.icon;
          return (
            <div key={metric.label} className="rounded-2xl surface-card p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--fg-secondary)]">{metric.label}</span>
                <Icon className="h-4 w-4 text-[var(--fg-muted)]" />
              </div>
              <p className="mt-3 font-display text-2xl font-bold tracking-tight text-[var(--fg)]">
                {metric.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Analytics + Recent Activity */}
      <div className="grid gap-5 lg:grid-cols-12 mb-10">
        <div className="lg:col-span-7 rounded-3xl surface-card p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-sm font-semibold text-[var(--fg)]">Weekly study activity</h2>
              <p className="text-xs text-[var(--fg-muted)] mt-0.5">
                Active minutes recorded across sessions
              </p>
            </div>
            <Link href="/analytics" className="text-xs font-medium text-[var(--accent)] hover:underline">
              Full analytics →
            </Link>
          </div>
          {data?.weeklyAnalytics && data.weeklyAnalytics.some((w) => w.studyMinutes > 0 || w.pagesStudied > 0) ? (
            <div className="h-[210px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.weeklyAnalytics} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "var(--fg-muted)" }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--fg-muted)" }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--surface)",
                      borderColor: "var(--border-strong)",
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="studyMinutes" name="Minutes" fill="var(--accent)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-[210px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border)] bg-[var(--bg-subtle)] text-center px-6">
              <Clock className="h-6 w-6 text-[var(--fg-muted)] mb-2" />
              <p className="text-sm font-medium text-[var(--fg)]">No study sessions recorded yet</p>
              <p className="mt-1 text-xs text-[var(--fg-muted)]">
                Open a PDF to begin tracking real active study time automatically.
              </p>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-3xl surface-card p-6">
          <h2 className="text-sm font-semibold text-[var(--fg)] mb-4">Recent activity</h2>
          {data?.recentActivity && data.recentActivity.length > 0 ? (
            <div className="space-y-3">
              {data.recentActivity.slice(0, 6).map((ev) => {
                const meta = ACTIVITY_LABELS[ev.event_type] || { label: ev.event_type, icon: BookOpen };
                const Icon = meta.icon;
                return (
                  <div key={ev.id} className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-muted)] text-[var(--accent)]">
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-[var(--fg)]">
                          {meta.label}
                          {ev.page_number ? ` · p. ${ev.page_number}` : ""}
                        </p>
                        <p className="truncate text-[11px] text-[var(--fg-muted)]">
                          {ev.document_title || "Library"}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-[11px] text-[var(--fg-muted)]">
                      {formatRelativeTime(ev.created_at)}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex h-[200px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border)] bg-[var(--bg-subtle)] text-center px-6">
              <Sparkles className="h-6 w-6 text-[var(--fg-muted)] mb-2" />
              <p className="text-sm font-medium text-[var(--fg)]">Your timeline is empty</p>
              <p className="mt-1 text-xs text-[var(--fg-muted)]">
                Questions, bookmarks, page views, and quizzes will appear here.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Document Library */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <h2 className="font-display text-xl font-bold tracking-tight text-[var(--fg)]">
            Document Library
          </h2>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--fg-muted)]" />
            <input
              type="search"
              placeholder="Search documents…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] pl-9 pr-4 text-xs text-[var(--fg)] placeholder:text-[var(--fg-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20 text-[var(--fg-muted)]">
            <Loader2 className="h-5 w-5 animate-spin mr-2" />
            Loading your library…
          </div>
        ) : filteredDocs.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] py-16 px-6 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface)] border border-[var(--border)] text-[var(--accent)] mb-4">
              <FileUp className="h-5 w-5" />
            </span>
            <h3 className="font-display text-lg font-semibold text-[var(--fg)]">
              {search ? "No matching PDFs found" : "No documents uploaded yet"}
            </h3>
            <p className="mt-1.5 max-w-sm mx-auto text-sm text-[var(--fg-secondary)]">
              Upload your first textbook, slide deck, or research paper to unlock grounded AI explanations and automatic page-level tracking.
            </p>
            <Button variant="accent" className="mt-6 gap-2" onClick={() => setUploadOpen(true)}>
              <FileUp className="h-4 w-4" />
              Upload your first PDF
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredDocs.map((doc) => (
              <div key={doc.id} className="group rounded-2xl surface-card p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-subtle)] border border-[var(--border)] text-[var(--accent)]">
                      <FileText className="h-5 w-5" />
                    </span>
                    <Badge
                      variant={
                        doc.status === "ready"
                          ? "success"
                          : doc.status === "failed"
                            ? "warning"
                            : "accent"
                      }
                    >
                      {doc.status}
                    </Badge>
                  </div>

                  {editingId === doc.id ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        autoFocus
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleRename(doc.id)}
                        className="h-8 flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2 text-sm text-[var(--fg)]"
                      />
                      <button
                        type="button"
                        onClick={() => handleRename(doc.id)}
                        className="p-1.5 text-[var(--success)] hover:bg-[var(--surface-muted)] rounded-lg cursor-pointer"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="p-1.5 text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] rounded-lg cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <h3 className="font-display text-base font-semibold text-[var(--fg)] truncate">
                      {doc.title}
                    </h3>
                  )}

                  <p className="mt-1 text-xs text-[var(--fg-muted)]">
                    {doc.page_count} pages · {formatFileSize(doc.file_size)}
                  </p>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-[var(--fg-secondary)]">Progress</span>
                      <span className="font-mono font-semibold text-[var(--fg)]">
                        {doc.completion_percent ?? 0}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                      <div
                        className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                        style={{ width: `${doc.completion_percent ?? 0}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between pt-4 border-t border-[var(--border)]">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      title="Rename document"
                      onClick={() => {
                        setEditingId(doc.id);
                        setEditingTitle(doc.title);
                      }}
                      className="p-1.5 rounded-lg text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Delete document"
                      onClick={() => handleDelete(doc.id)}
                      className="p-1.5 rounded-lg text-[var(--fg-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <Link href={`/learn/${doc.id}?page=${doc.last_page_number || 1}`}>
                    <Button variant="secondary" size="sm" className="gap-1.5">
                      Open
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <DocumentUploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={(id) => {
          loadDashboard();
          router.push(`/learn/${id}`);
        }}
      />
    </AppShell>
  );
}
