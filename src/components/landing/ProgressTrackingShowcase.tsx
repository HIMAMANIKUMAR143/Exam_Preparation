"use client";

import { useRef, useState } from "react";
import {
  motion,
  useScroll,
  useSpring,
  useTransform,
  useMotionValueEvent,
  useReducedMotion,
  type MotionValue,
} from "framer-motion";
import { STATUS_META } from "@/lib/progress/engine";
import type { PageLearningStatus } from "@/types/progress";
import { cn } from "@/lib/utils";

const WEIGHT_FACTORS = [
  { label: "Active Reading Evidence", weight: 40, color: "var(--accent)", note: "Tab visibility & focused heartbeat time" },
  { label: "AI Learning Interaction", weight: 25, color: "#6366f1", note: "Questions, explanations & follow-ups" },
  { label: "Quiz Performance (Mastery)", weight: 25, color: "var(--success)", note: "Demonstrated understanding from quizzes" },
  { label: "Content Interaction", weight: 10, color: "var(--warning)", note: "Highlights, bookmarks & scroll depth" },
];

const SAMPLE_PAGES: Array<{
  page: number;
  topic: string;
  status: PageLearningStatus;
  activeSec: number;
  questions: number;
  quiz: number | null;
}> = [
  { page: 1, topic: "Course Introduction", status: "reviewed", activeSec: 210, questions: 2, quiz: 95 },
  { page: 2, topic: "Vector Spaces", status: "studied", activeSec: 245, questions: 3, quiz: 85 },
  { page: 3, topic: "Linear Maps", status: "studied", activeSec: 190, questions: 1, quiz: 80 },
  { page: 4, topic: "Eigenvalues", status: "partially_studied", activeSec: 120, questions: 2, quiz: null },
  { page: 5, topic: "Diagonalization", status: "reading", activeSec: 54, questions: 0, quiz: null },
  { page: 6, topic: "Orthogonality", status: "visited", activeSec: 12, questions: 0, quiz: null },
  { page: 7, topic: "Gram-Schmidt", status: "not_visited", activeSec: 0, questions: 0, quiz: null },
  { page: 8, topic: "SVD Decomposition", status: "not_visited", activeSec: 0, questions: 0, quiz: null },
];

function ScrollFillBar({
  factor,
  index,
  scrollYProgress,
}: {
  factor: (typeof WEIGHT_FACTORS)[number];
  index: number;
  scrollYProgress: MotionValue<number>;
}) {
  const prefersReduced = useReducedMotion();
  const targetRatio = Math.min(1, (factor.weight * 2.2) / 100);

  // Staggered enter (fill as you scroll toward the card) & exit (return to 0 when moving above/below)
  const fillStart = 0.08 + index * 0.045;
  const fillPeak = 0.34 + index * 0.04;
  const holdEnd = 0.62 - (3 - index) * 0.025;
  const resetEnd = 0.90 - (3 - index) * 0.025;

  const rawFill = useTransform(
    scrollYProgress,
    [0, fillStart, fillPeak, holdEnd, resetEnd, 1],
    prefersReduced ? [1, 1, 1, 1, 1, 1] : [0, 0, 1, 1, 0, 0]
  );

  // Smooth spring damping so mouse-wheel scrolling feels fluid & continuous
  const smoothFill = useSpring(rawFill, {
    stiffness: 180,
    damping: 26,
    mass: 0.35,
  });

  const scaleX = useTransform(smoothFill, (v) => v * targetRatio);
  const labelOpacity = useTransform(smoothFill, [0, 1], [0.45, 1]);
  const [displayPct, setDisplayPct] = useState(prefersReduced ? factor.weight : 0);

  useMotionValueEvent(smoothFill, "change", (latest) => {
    if (prefersReduced) return;
    setDisplayPct(Math.round(Math.max(0, Math.min(1, latest)) * factor.weight));
  });

  return (
    <div>
      <div className="flex items-baseline justify-between text-xs mb-1.5">
        <span className="font-medium text-[var(--fg)]">{factor.label}</span>
        <motion.span
          style={{ opacity: prefersReduced ? 1 : labelOpacity }}
          className="font-mono tabular-nums font-semibold text-[var(--fg-secondary)]"
        >
          {displayPct}%
        </motion.span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
        <motion.div
          style={{
            backgroundColor: factor.color,
            scaleX: prefersReduced ? targetRatio : scaleX,
            transformOrigin: "left center",
          }}
          className="h-full w-full rounded-full will-change-transform"
        />
      </div>
      <p className="mt-1 text-[11px] text-[var(--fg-muted)]">{factor.note}</p>
    </div>
  );
}

export function ProgressTrackingShowcase() {
  const [selectedPage, setSelectedPage] = useState(SAMPLE_PAGES[1]);
  const barsRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: barsRef,
    offset: ["start end", "end start"],
  });

  return (
    <section className="relative mx-auto max-w-7xl px-5 sm:px-8 py-24 md:py-32 border-t border-[var(--border)]">
      <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-5">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[var(--accent)]">
            Explainable progress
          </p>
          <h2 className="mt-4 font-display text-[clamp(2rem,3.8vw,3.1rem)] font-bold leading-[1.06] tracking-[-0.035em] text-[var(--fg)]">
            Opening a PDF is not studying it.
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-[var(--fg-secondary)]">
            StudyAI separates engagement from mastery. Background tab time is never counted, and asking a single question never falsely marks a page as mastered.
          </p>

          <div ref={barsRef} className="mt-8 space-y-4">
            {WEIGHT_FACTORS.map((f, index) => (
              <ScrollFillBar
                key={f.label}
                factor={f}
                index={index}
                scrollYProgress={scrollYProgress}
              />
            ))}
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="rounded-[28px] surface-card p-6 sm:p-7">
            <div className="flex items-center justify-between mb-5">
              <div>
                <p className="text-sm font-semibold text-[var(--fg)]">
                  Page-level evidence map
                </p>
                <p className="text-xs text-[var(--fg-muted)] mt-0.5">
                  Select a page to inspect how its status is calculated
                </p>
              </div>
              <span className="font-mono text-[11px] text-[var(--fg-muted)]">
                Sample preview
              </span>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {SAMPLE_PAGES.map((item) => {
                const meta = STATUS_META[item.status];
                const isSelected = selectedPage.page === item.page;
                return (
                  <button
                    key={item.page}
                    type="button"
                    onClick={() => setSelectedPage(item)}
                    className={cn(
                      "flex flex-col items-center justify-center rounded-xl border py-3 px-1 transition-all cursor-pointer",
                      isSelected
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] shadow-sm scale-[1.03]"
                        : "border-[var(--border)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)]"
                    )}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full mb-1.5"
                      style={{ backgroundColor: meta.dotColor }}
                    />
                    <span className="font-mono text-[11px] font-semibold text-[var(--fg)]">
                      p.{item.page}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-[11px] text-[var(--fg-muted)]">
                    PAGE {selectedPage.page}
                  </p>
                  <p className="font-display text-lg font-semibold text-[var(--fg)]">
                    {selectedPage.topic}
                  </p>
                </div>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium",
                    STATUS_META[selectedPage.status].colorClass
                  )}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: STATUS_META[selectedPage.status].dotColor }}
                  />
                  {STATUS_META[selectedPage.status].label}
                </span>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-4 border-t border-[var(--border)] pt-4">
                <div>
                  <p className="text-[11px] text-[var(--fg-muted)]">Active reading</p>
                  <p className="font-display text-lg font-semibold text-[var(--fg)] mt-0.5">
                    {Math.floor(selectedPage.activeSec / 60)}m {selectedPage.activeSec % 60}s
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[var(--fg-muted)]">AI questions</p>
                  <p className="font-display text-lg font-semibold text-[var(--fg)] mt-0.5">
                    {selectedPage.questions}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[var(--fg-muted)]">Quiz mastery</p>
                  <p className="font-display text-lg font-semibold text-[var(--fg)] mt-0.5">
                    {selectedPage.quiz !== null ? `${selectedPage.quiz}%` : "Pending"}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-xs text-[var(--fg-secondary)]">
                {STATUS_META[selectedPage.status].description}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
