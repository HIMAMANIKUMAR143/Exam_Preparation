"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform, useReducedMotion } from "framer-motion";
import { FileUp, Sparkles, TrendingUp, BookOpen, Check } from "lucide-react";
import { FloatingSectionCard } from "./FloatingSectionCard";

const STEPS = [
  {
    number: "01",
    title: "Upload your PDF",
    description:
      "Drop in textbooks, lecture slides, or research papers. StudyAI extracts every page while preserving exact numbering and builds semantic embeddings automatically.",
    icon: FileUp,
    baseRotate: -1.6,
    floatY: 6,
    floatDuration: 7.4,
    delay: 0.1,
    scrollOffsetY: 36,
    scrollOffsetX: -18,
    visual: (
      <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-4 space-y-2.5 shadow-sm">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-medium text-[var(--fg)]">Algorithms_Notes.pdf</span>
          <span className="font-mono text-[10px] text-[var(--success)]">Indexed</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
          <div className="h-full w-full rounded-full bg-[var(--accent)]" />
        </div>
        <div className="grid grid-cols-3 gap-2 pt-1">
          {["Extracting", "Chunking", "Embedding"].map((stage) => (
            <div
              key={stage}
              className="flex items-center gap-1 text-[10px] text-[var(--fg-secondary)]"
            >
              <Check className="h-3 w-3 text-[var(--success)] shrink-0" />
              <span className="truncate">{stage}</span>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    number: "02",
    title: "Learn with AI",
    description:
      "Read side-by-side with a grounded AI tutor. Ask questions, highlight confusing passages, generate worked examples, and jump straight to cited source pages.",
    icon: Sparkles,
    baseRotate: 0.8,
    floatY: 8,
    floatDuration: 8.2,
    delay: 0.25,
    scrollOffsetY: -22,
    scrollOffsetX: 0,
    visual: (
      <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-4 space-y-2.5 shadow-sm">
        <div className="rounded-lg bg-[var(--fg)] px-3 py-1.5 text-[11px] text-[var(--bg)] w-fit ml-auto">
          Simplify dynamic programming
        </div>
        <div className="rounded-lg bg-[var(--surface)] border border-[var(--border)] px-3 py-2 text-[11px] text-[var(--fg-secondary)] leading-relaxed">
          Solve smaller overlapping subproblems once and cache results in a table.
          <div className="mt-1.5 flex items-center gap-1 text-[10px] font-medium text-[var(--accent)]">
            <BookOpen className="h-3 w-3" />
            Source: Page 19
          </div>
        </div>
      </div>
    ),
  },
  {
    number: "03",
    title: "Track your progress",
    description:
      "Every page visit, active reading minute, question, highlight, and quiz score updates an explainable progress model. Close the tab and resume right where you left off.",
    icon: TrendingUp,
    baseRotate: 1.8,
    floatY: 6.5,
    floatDuration: 7.9,
    delay: 0.4,
    scrollOffsetY: 42,
    scrollOffsetX: 18,
    visual: (
      <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-4 space-y-2.5 shadow-sm">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-medium text-[var(--fg)]">Chapter 3 Progress</span>
          <span className="font-mono font-semibold text-[var(--accent)]">78%</span>
        </div>
        <div className="flex gap-1">
          {[1, 1, 1, 1, 1, 0.6, 0.6, 0.25, 0, 0].map((v, i) => (
            <div
              key={i}
              className="h-6 flex-1 rounded-[4px]"
              style={{
                backgroundColor:
                  v === 1
                    ? "var(--accent)"
                    : v === 0.6
                      ? "var(--accent-glow)"
                      : v === 0.25
                        ? "var(--warning-soft)"
                        : "var(--surface-muted)",
              }}
            />
          ))}
        </div>
        <p className="text-[10px] text-[var(--fg-muted)]">
          Session saved automatically · Resume on p. 19
        </p>
      </div>
    ),
  },
];

function StepFloatingCard({
  step,
  scrollYProgress,
}: {
  step: (typeof STEPS)[number];
  scrollYProgress: ReturnType<typeof useScroll>["scrollYProgress"];
}) {
  const prefersReduced = useReducedMotion();
  const Icon = step.icon;

  // Smooth reversible scroll-linked convergence/drift
  const y = useTransform(
    scrollYProgress,
    [0, 0.5, 1],
    prefersReduced ? [0, 0, 0] : [step.scrollOffsetY, 0, -step.scrollOffsetY * 0.55]
  );
  const x = useTransform(
    scrollYProgress,
    [0, 0.5, 1],
    prefersReduced ? [0, 0, 0] : [step.scrollOffsetX, 0, -step.scrollOffsetX * 0.4]
  );

  return (
    <motion.div style={{ y, x }} className="h-full">
      <FloatingSectionCard
        baseRotate={step.baseRotate}
        floatY={step.floatY}
        floatRotate={0.55}
        floatDuration={step.floatDuration}
        delay={step.delay}
        tiltIntensity={step.number === "02" ? 4.5 : 6}
        parallaxStrength={step.number === "01" ? 16 : step.number === "02" ? -12 : 18}
        hoverScale={1.03}
      >
        <div className="flex h-full flex-col justify-between p-6 sm:p-7">
          <div>
            <div className="flex items-center justify-between mb-6">
              <span className="font-mono text-xs font-medium text-[var(--fg-muted)]">
                {step.number}
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--surface-muted)] text-[var(--fg)] group-hover/float:bg-[var(--accent-soft)] group-hover/float:text-[var(--accent)] transition-colors">
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <h3 className="font-display text-xl font-semibold tracking-[-0.02em] text-[var(--fg)]">
              {step.title}
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--fg-secondary)]">
              {step.description}
            </p>
          </div>
          <div className="mt-7">{step.visual}</div>
        </div>
      </FloatingSectionCard>
    </motion.div>
  );
}

export function HowItWorks() {
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      className="relative mx-auto max-w-7xl px-5 sm:px-8 py-24 md:py-32"
    >
      {/* Subtle section ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[360px] w-[min(780px,100vw)] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-45 blur-3xl"
        style={{
          background: "radial-gradient(ellipse at center, var(--accent-soft) 0%, transparent 72%)",
        }}
      />

      <div className="max-w-2xl">
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-[var(--accent)]">
          How it works
        </p>
        <h2 className="mt-4 font-display text-[clamp(2rem,4vw,3.35rem)] font-bold leading-[1.06] tracking-[-0.035em] text-[var(--fg)]">
          From dense PDF to real comprehension in three steps.
        </h2>
      </div>

      <div className="mt-16 grid gap-7 md:grid-cols-3 hero-perspective">
        {STEPS.map((step) => (
          <StepFloatingCard
            key={step.number}
            step={step}
            scrollYProgress={scrollYProgress}
          />
        ))}
      </div>
    </section>
  );
}
