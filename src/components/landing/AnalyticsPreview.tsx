"use client";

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

const WEEKLY_DATA = [
  { day: "Mon", minutes: 52, pages: 8, questions: 6 },
  { day: "Tue", minutes: 74, pages: 12, questions: 9 },
  { day: "Wed", minutes: 41, pages: 6, questions: 4 },
  { day: "Thu", minutes: 96, pages: 15, questions: 13 },
  { day: "Fri", minutes: 68, pages: 10, questions: 7 },
  { day: "Sat", minutes: 112, pages: 18, questions: 16 },
  { day: "Sun", minutes: 64, pages: 11, questions: 8 },
];

export function AnalyticsPreview() {
  return (
    <section
      id="analytics"
      className="relative mx-auto max-w-7xl px-5 sm:px-8 py-24 md:py-32 border-t border-[var(--border)]"
    >
      <div className="max-w-2xl mb-12">
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-[var(--accent)]">
          Learning analytics
        </p>
        <h2 className="mt-4 font-display text-[clamp(2rem,4vw,3.25rem)] font-bold leading-[1.06] tracking-[-0.035em] text-[var(--fg)]">
          See exactly where your study hours go.
        </h2>
        <p className="mt-3 text-[15px] text-[var(--fg-secondary)]">
          Track active reading trends, pages studied, questions asked, and topics ready for revision—clearly separated from demo previews inside your workspace.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-3xl surface-card p-6 sm:p-7">
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="text-sm font-semibold text-[var(--fg)]">Weekly active study time</p>
              <p className="text-xs text-[var(--fg-muted)] mt-0.5">
                Focused reading minutes (background tabs excluded)
              </p>
            </div>
            <span className="font-display text-2xl font-bold tracking-tight text-[var(--fg)]">
              8.5h
            </span>
          </div>

          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={WEEKLY_DATA} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="previewAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "var(--fg-muted)" }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "var(--fg-muted)" }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border-strong)",
                    borderRadius: 12,
                    fontSize: 12,
                    color: "var(--fg)",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="minutes"
                  name="Minutes"
                  stroke="var(--accent)"
                  strokeWidth={2.5}
                  fill="url(#previewAreaGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-3xl surface-card p-6 sm:p-7">
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="text-sm font-semibold text-[var(--fg)]">Pages studied &amp; questions</p>
              <p className="text-xs text-[var(--fg-muted)] mt-0.5">
                Daily comprehension volume
              </p>
            </div>
            <span className="font-mono text-xs font-medium text-[var(--success)]">
              80 pages
            </span>
          </div>

          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={WEEKLY_DATA} margin={{ top: 6, right: 4, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "var(--fg-muted)" }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "var(--fg-muted)" }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border-strong)",
                    borderRadius: 12,
                    fontSize: 12,
                    color: "var(--fg)",
                  }}
                />
                <Bar dataKey="pages" name="Pages" fill="var(--accent)" radius={[6, 6, 0, 0]} />
                <Bar dataKey="questions" name="Questions" fill="var(--border-strong)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </section>
  );
}
