"use client";

import {
  FileUp,
  Sparkles,
  BookOpen,
  Bookmark,
  CheckCircle2,
  HelpCircle,
  FileText,
  ArrowUpRight,
  Clock,
  Send,
} from "lucide-react";

/**
 * 1. PDF Upload Card
 */
export function PdfUploadCard() {
  return (
    <div className="w-[238px] p-3.5 text-left select-none">
      <div className="flex items-center justify-between mb-2.5">
        <span className="text-[11px] font-semibold tracking-tight text-[var(--fg)]">
          Upload Document
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--success-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--success)]">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" />
          Ready
        </span>
      </div>

      <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-3 text-center">
        <div className="mx-auto mb-1.5 flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
          <FileUp className="h-3.5 w-3.5" strokeWidth={2.2} />
        </div>
        <p className="text-[10.5px] font-medium text-[var(--fg-secondary)]">
          Drop your PDF or browse
        </p>
        <p className="text-[9.5px] text-[var(--fg-muted)] mt-0.5">Up to 50 MB · Auto-indexed</p>
      </div>

      <div className="mt-2.5 flex items-center gap-2 rounded-lg bg-[var(--surface-muted)] px-2.5 py-2">
        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--surface)] border border-[var(--border)] text-[var(--accent)]">
          <FileText className="h-3 w-3" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[10.5px] font-medium text-[var(--fg)]">
            Thermodynamics_Ch4.pdf
          </p>
          <p className="text-[9.5px] text-[var(--fg-muted)]">48 pages · Embedded</p>
        </div>
      </div>
    </div>
  );
}

/**
 * 2. AI Tutor Card
 */
export function AiTutorCard() {
  return (
    <div className="w-[272px] p-3.5 text-left select-none">
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-1.5">
          <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[var(--accent-soft)] text-[var(--accent)]">
            <Sparkles className="h-3 w-3" />
          </span>
          <span className="text-[11px] font-semibold tracking-tight text-[var(--fg)]">
            AI Tutor
          </span>
        </div>
        <span className="font-mono text-[9.5px] text-[var(--fg-muted)]">RAG · Grounded</span>
      </div>

      <div className="flex justify-end mb-2">
        <div className="max-w-[88%] rounded-2xl rounded-br-md bg-[var(--fg)] px-3 py-1.5 text-[10.5px] leading-snug text-[var(--bg)]">
          Why does entropy increase in spontaneous processes?
        </div>
      </div>

      <div className="rounded-2xl rounded-bl-md bg-[var(--surface-muted)] px-3 py-2.5 text-[10.5px] leading-relaxed text-[var(--fg-secondary)]">
        Energy disperses into more accessible microstates, increasing total disorder ΔS &gt; 0 for isolated systems.
        <div className="mt-2 flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-md bg-[var(--surface)] border border-[var(--border)] px-1.5 py-0.5 text-[9.5px] font-medium text-[var(--accent)]">
            <BookOpen className="h-2.5 w-2.5" />
            Page 14
          </span>
          <span className="inline-flex items-center gap-1 rounded-md bg-[var(--surface)] border border-[var(--border)] px-1.5 py-0.5 text-[9.5px] font-medium text-[var(--fg-muted)]">
            Page 15
          </span>
        </div>
      </div>

      <div className="mt-2.5 flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] px-3 py-1.5">
        <span className="flex-1 text-[10px] text-[var(--fg-muted)]">
          Ask about page 14…
        </span>
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent)] text-white">
          <Send className="h-2.5 w-2.5" />
        </span>
      </div>
    </div>
  );
}

/**
 * 3. Learning Progress Card
 */
export function LearningProgressCard() {
  const pct = 68;
  const r = 26;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;

  return (
    <div className="w-[218px] p-3.5 text-left select-none">
      <div className="flex items-center justify-between mb-3">
        <span className="text-[11px] font-semibold tracking-tight text-[var(--fg)]">
          Learning Progress
        </span>
        <span className="text-[10px] font-medium text-[var(--accent)]">Active</span>
      </div>

      <div className="flex items-center gap-3.5">
        <div className="relative h-[64px] w-[64px] shrink-0">
          <svg className="h-full w-full -rotate-90" viewBox="0 0 64 64">
            <circle
              cx="32"
              cy="32"
              r={r}
              fill="none"
              stroke="var(--surface-muted)"
              strokeWidth="6"
            />
            <circle
              cx="32"
              cy="32"
              r={r}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={c}
              strokeDashoffset={offset}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="font-display text-[13px] font-bold tracking-tight text-[var(--fg)]">
              {pct}%
            </span>
          </div>
        </div>

        <div className="space-y-1">
          <p className="text-[12px] font-semibold text-[var(--fg)]">
            34 <span className="font-normal text-[var(--fg-muted)]">/ 50 pages</span>
          </p>
          <p className="text-[10px] text-[var(--fg-muted)] leading-snug">
            Verified reading &amp; quiz mastery
          </p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-1.5 border-t border-[var(--border)] pt-2.5 text-center">
        <div>
          <p className="text-[10.5px] font-semibold text-[var(--fg)]">26</p>
          <p className="text-[8.5px] text-[var(--fg-muted)]">Studied</p>
        </div>
        <div>
          <p className="text-[10.5px] font-semibold text-[var(--accent)]">8</p>
          <p className="text-[8.5px] text-[var(--fg-muted)]">Partial</p>
        </div>
        <div>
          <p className="text-[10.5px] font-semibold text-[var(--fg-muted)]">16</p>
          <p className="text-[8.5px] text-[var(--fg-muted)]">Unread</p>
        </div>
      </div>
    </div>
  );
}

/**
 * 4. Study Analytics Card
 */
export function StudyAnalyticsCard() {
  const bars = [38, 62, 48, 86, 70, 94, 65];
  const days = ["M", "T", "W", "T", "F", "S", "S"];
  return (
    <div className="w-[232px] p-3.5 text-left select-none">
      <div className="flex items-center justify-between mb-1">
        <span className="text-[11px] font-semibold tracking-tight text-[var(--fg)]">
          Weekly Analytics
        </span>
        <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-[var(--success)]">
          +14% <ArrowUpRight className="h-2.5 w-2.5" />
        </span>
      </div>
      <div className="flex items-baseline gap-2 mb-3">
        <span className="font-display text-lg font-bold tracking-tight text-[var(--fg)]">
          12.4h
        </span>
        <span className="text-[10px] text-[var(--fg-muted)]">42 questions asked</span>
      </div>

      <div className="flex h-[52px] items-end justify-between gap-1.5 px-0.5">
        {bars.map((h, i) => (
          <div key={i} className="flex flex-1 flex-col items-center gap-1">
            <div
              className="w-full rounded-t-[4px] transition-colors"
              style={{
                height: `${Math.round((h / 100) * 38)}px`,
                backgroundColor: i === 5 ? "var(--accent)" : "var(--border-strong)",
              }}
            />
            <span className="text-[8.5px] font-medium text-[var(--fg-muted)]">
              {days[i]}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * 5. Quiz Performance Card
 */
export function QuizPerformanceCard() {
  return (
    <div className="w-[210px] p-3.5 text-left select-none">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-semibold tracking-tight text-[var(--fg)]">
          Quiz Mastery
        </span>
        <span className="rounded-full bg-[var(--success-soft)] px-2 py-0.5 text-[9.5px] font-semibold text-[var(--success)]">
          Ch. 4
        </span>
      </div>
      <div className="flex items-baseline justify-between mb-2">
        <span className="font-display text-2xl font-bold tracking-tight text-[var(--fg)]">
          92%
        </span>
        <span className="text-[10px] text-[var(--fg-muted)]">11 / 12 correct</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
        <div className="h-full w-[92%] rounded-full bg-[var(--success)]" />
      </div>
      <p className="mt-2 text-[9.5px] text-[var(--fg-muted)]">
        Mastery verified across 4 concepts
      </p>
    </div>
  );
}

/**
 * 6. Recent Activity Card
 */
export function RecentActivityCard() {
  const items = [
    { icon: BookOpen, label: "Viewed Page 14", time: "2m", tone: "text-[var(--fg-secondary)]" },
    { icon: HelpCircle, label: "Asked AI about Carnot", time: "6m", tone: "text-[var(--accent)]" },
    { icon: Bookmark, label: "Bookmarked Eq. 4.12", time: "11m", tone: "text-[var(--warning)]" },
    { icon: CheckCircle2, label: "Quiz completed · 92%", time: "18m", tone: "text-[var(--success)]" },
  ];

  return (
    <div className="w-[228px] p-3.5 text-left select-none">
      <p className="text-[11px] font-semibold tracking-tight text-[var(--fg)] mb-2.5">
        Recent Activity
      </p>
      <div className="space-y-2">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[var(--surface-muted)]">
                  <Icon className={`h-2.5 w-2.5 ${item.tone}`} />
                </span>
                <span className="truncate text-[10.5px] text-[var(--fg-secondary)]">
                  {item.label}
                </span>
              </div>
              <span className="text-[9px] text-[var(--fg-muted)] shrink-0">{item.time}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * 7. Document Overview Card
 */
export function DocumentOverviewCard() {
  return (
    <div className="w-[224px] p-3 text-left select-none">
      <div className="flex items-center gap-3">
        {/* Miniature PDF thumbnail */}
        <div className="relative flex h-[64px] w-[48px] shrink-0 flex-col justify-between rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-1.5 shadow-sm">
          <div className="h-1.5 w-7 rounded-full bg-[var(--accent)]/60" />
          <div className="space-y-1">
            <div className="h-1 w-full rounded-full bg-[var(--border-strong)]" />
            <div className="h-1 w-5/6 rounded-full bg-[var(--border-strong)]" />
            <div className="h-1 w-4/6 rounded-full bg-[var(--border-strong)]" />
          </div>
          <span className="font-mono text-[7px] font-semibold text-[var(--fg-muted)]">
            PDF
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-semibold text-[var(--fg)]">
            Neural Networks.pdf
          </p>
          <p className="text-[9.5px] text-[var(--fg-muted)] mt-0.5">64 pages · Last open p. 49</p>
          <div className="mt-2">
            <div className="flex items-center justify-between text-[9px] mb-1">
              <span className="text-[var(--fg-muted)]">Completion</span>
              <span className="font-semibold text-[var(--fg)]">76%</span>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
              <div className="h-full w-[76%] rounded-full bg-[var(--accent)]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * 8. Study Time Card
 */
export function StudyTimeCard() {
  return (
    <div className="w-[214px] p-3.5 text-left select-none">
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-1.5 text-[var(--fg-muted)]">
          <Clock className="h-3 w-3" />
          <span className="text-[10.5px] font-medium text-[var(--fg)]">Active Time</span>
        </div>
        <span className="text-[9.5px] font-semibold text-[var(--success)]">+18%</span>
      </div>
      <p className="font-display text-xl font-bold tracking-tight text-[var(--fg)]">
        4h 12m
      </p>
      <p className="text-[9.5px] text-[var(--fg-muted)] mb-2.5">Focused reading today</p>

      <svg className="h-9 w-full overflow-visible" viewBox="0 0 180 36" fill="none">
        <defs>
          <linearGradient id="studyTimeFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M0 28 C25 26, 35 16, 58 20 C82 24, 98 8, 122 12 C145 16, 160 6, 180 4 L180 36 L0 36 Z"
          fill="url(#studyTimeFill)"
        />
        <path
          d="M0 28 C25 26, 35 16, 58 20 C82 24, 98 8, 122 12 C145 16, 160 6, 180 4"
          stroke="var(--accent)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="180" cy="4" r="3" fill="var(--accent)" />
      </svg>
    </div>
  );
}

/**
 * 9. PDF Preview Card
 */
export function PdfPreviewCard() {
  return (
    <div className="w-[210px] p-3 text-left select-none">
      <div className="flex items-center justify-between mb-2">
        <span className="font-mono text-[9px] font-medium text-[var(--fg-muted)]">
          PAGE 23
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-1.5 py-0.5 text-[9px] font-medium text-[var(--accent)]">
          Reading
        </span>
      </div>

      <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-2.5 space-y-1.5">
        <p className="font-display text-[10px] font-bold text-[var(--fg)] tracking-tight">
          2.3 Gradient Descent
        </p>
        <div className="h-1 w-full rounded-full bg-[var(--border-strong)]" />
        <div className="h-1 w-11/12 rounded-full bg-[var(--border-strong)]" />
        <div className="rounded bg-[var(--accent-soft)] px-1.5 py-1 border-l-2 border-[var(--accent)]">
          <div className="h-1 w-10/12 rounded-full bg-[var(--accent)]/60" />
        </div>
        <div className="h-1 w-9/12 rounded-full bg-[var(--border-strong)]" />
      </div>
    </div>
  );
}
