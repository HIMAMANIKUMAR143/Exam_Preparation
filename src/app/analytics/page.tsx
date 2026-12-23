"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, TrendingUp, Clock, BookOpen, HelpCircle, Award, AlertTriangle } from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { AppShell } from "@/components/dashboard/AppShell";
import { STATUS_META } from "@/lib/progress/engine";
import { formatDuration } from "@/lib/utils";
import type { PageLearningStatus } from "@/types/progress";
import type { WeeklyAnalyticsPoint } from "@/types/tracking";

interface AnalyticsPayload {
  configured: boolean;
  overallProgress: number;
  totalActiveSeconds: number;
  studiedPages: number;
  unvisitedPages: number;
  questionsAsked: number;
  quizAccuracy: number;
  weeklyActivity: WeeklyAnalyticsPoint[];
  documentsBreakdown: Array<{
    documentId: string;
    title: string;
    totalPages: number;
    completionPercent: number;
    studiedPages: number;
    notVisitedPages: number;
    activeSeconds: number;
    avgMasteryScore: number;
    pages: Array<{ pageNumber: number; status: PageLearningStatus; overallScore: number; quizScore: number | null }>;
  }>;
  revisionPages: Array<{
    documentId: string;
    documentTitle: string;
    pageNumber: number;
    status: string;
    quizScore: number | null;
  }>;
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/analytics", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => setData(json))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell>
      <div className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.035em] text-[var(--fg)]">
          Learning Analytics
        </h1>
        <p className="mt-1.5 text-sm text-[var(--fg-secondary)]">
          Active reading time, concept mastery, and page-level revision targets across your library.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24 text-[var(--fg-muted)]">
          <Loader2 className="h-5 w-5 animate-spin mr-2" />
          Calculating analytics…
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 mb-8">
            {[
              { label: "Overall progress", value: `${data?.overallProgress ?? 0}%`, icon: TrendingUp },
              { label: "Active study time", value: formatDuration(data?.totalActiveSeconds ?? 0), icon: Clock },
              { label: "Pages studied", value: String(data?.studiedPages ?? 0), icon: BookOpen },
              { label: "Questions asked", value: String(data?.questionsAsked ?? 0), icon: HelpCircle },
              { label: "Quiz accuracy", value: `${data?.quizAccuracy ?? 0}%`, icon: Award },
            ].map((k) => {
              const Icon = k.icon;
              return (
                <div key={k.label} className="rounded-2xl surface-card p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[var(--fg-secondary)]">{k.label}</span>
                    <Icon className="h-4 w-4 text-[var(--fg-muted)]" />
                  </div>
                  <p className="mt-2.5 font-display text-2xl font-bold text-[var(--fg)]">
                    {k.value}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="grid gap-5 lg:grid-cols-12 mb-8">
            <div className="lg:col-span-7 rounded-3xl surface-card p-6">
              <h2 className="text-sm font-semibold text-[var(--fg)] mb-5">Daily study time (minutes)</h2>
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data?.weeklyActivity || []} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                    <defs>
                      <linearGradient id="anaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.28} />
                        <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "var(--fg-muted)" }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--fg-muted)" }} />
                    <Tooltip contentStyle={{ backgroundColor: "var(--surface)", borderColor: "var(--border-strong)", borderRadius: 12, fontSize: 12 }} />
                    <Area type="monotone" dataKey="studyMinutes" name="Minutes" stroke="var(--accent)" strokeWidth={2.5} fill="url(#anaGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-3xl surface-card p-6">
              <h2 className="text-sm font-semibold text-[var(--fg)] mb-5">Pages &amp; questions</h2>
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.weeklyActivity || []} margin={{ top: 6, right: 4, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "var(--fg-muted)" }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--fg-muted)" }} />
                    <Tooltip contentStyle={{ backgroundColor: "var(--surface)", borderColor: "var(--border-strong)", borderRadius: 12, fontSize: 12 }} />
                    <Bar dataKey="pagesStudied" name="Pages" fill="var(--accent)" radius={[5, 5, 0, 0]} />
                    <Bar dataKey="questionsAsked" name="Questions" fill="var(--border-strong)" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Revision recommendations */}
          {data?.revisionPages && data.revisionPages.length > 0 && (
            <div className="rounded-3xl surface-card p-6 mb-8">
              <div className="flex items-center gap-2 mb-4">
                <AlertTriangle className="h-4 w-4 text-[var(--warning)]" />
                <h2 className="text-sm font-semibold text-[var(--fg)]">Pages needing revision</h2>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {data.revisionPages.map((rp) => (
                  <Link
                    key={`${rp.documentId}-${rp.pageNumber}`}
                    href={`/learn/${rp.documentId}?page=${rp.pageNumber}`}
                    className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] px-4 py-3 hover:border-[var(--accent)]/40 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[var(--fg)]">{rp.documentTitle}</p>
                      <p className="text-[11px] text-[var(--fg-muted)]">
                        Page {rp.pageNumber} {rp.quizScore !== null ? `· Quiz ${rp.quizScore}%` : "· Needs quiz check"}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-[var(--accent)] shrink-0">Open →</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Document page heatmaps */}
          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold text-[var(--fg)]">Document progress maps</h2>
            {(!data?.documentsBreakdown || data.documentsBreakdown.length === 0) ? (
              <div className="rounded-3xl border border-dashed border-[var(--border)] bg-[var(--bg-subtle)] p-12 text-center">
                <p className="text-sm font-medium text-[var(--fg)]">No documents tracked yet</p>
                <p className="mt-1 text-xs text-[var(--fg-muted)]">
                  Upload and study a PDF from your dashboard to inspect clickable page-by-page mastery maps.
                </p>
              </div>
            ) : (
              data.documentsBreakdown.map((doc) => (
                <div key={doc.documentId} className="rounded-2xl surface-card p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div>
                      <h3 className="font-display text-base font-semibold text-[var(--fg)]">{doc.title}</h3>
                      <p className="text-xs text-[var(--fg-muted)]">
                        {doc.studiedPages}/{doc.totalPages} studied · {formatDuration(doc.activeSeconds)} active · Avg mastery {doc.avgMasteryScore}%
                      </p>
                    </div>
                    <span className="font-mono text-sm font-semibold text-[var(--accent)]">
                      {doc.completionPercent}%
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {Array.from({ length: doc.totalPages }, (_, i) => i + 1).map((p) => {
                      const entry = doc.pages.find((x) => x.pageNumber === p);
                      const status = entry?.status ?? "not_visited";
                      const meta = STATUS_META[status];
                      return (
                        <Link
                          key={p}
                          href={`/learn/${doc.documentId}?page=${p}`}
                          title={`Page ${p}: ${meta.label}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[11px] font-mono text-[var(--fg)] hover:scale-105 transition-transform"
                          style={{
                            backgroundColor:
                              status === "not_visited" ? "var(--bg-subtle)" : `${meta.dotColor}22`,
                            borderColor: status === "not_visited" ? "var(--border)" : meta.dotColor,
                          }}
                        >
                          {p}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </AppShell>
  );
}
