"use client";

import { useRef, useState } from "react";
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useReducedMotion,
} from "framer-motion";
import { BookOpen, Sparkles, Lightbulb, FileCheck2, Send } from "lucide-react";
import { FloatingSectionCard } from "./FloatingSectionCard";
import { cn } from "@/lib/utils";

type DemoMode = "explain" | "example" | "notes";

const DEMO_CONTENT: Record<
  DemoMode,
  {
    label: string;
    icon: typeof Sparkles;
    prompt: string;
    citedPage: number;
    highlightLine: number;
    response: string;
    bullets: string[];
  }
> = {
  explain: {
    label: "Explain concept",
    icon: Sparkles,
    prompt: "Explain the vanishing gradient problem on page 28 in simple terms.",
    citedPage: 28,
    highlightLine: 1,
    response:
      "During backpropagation, gradients are multiplied layer by layer using the chain rule. When activation derivatives are less than 1 (such as sigmoid), repeated multiplication shrinks the signal exponentially toward zero.",
    bullets: [
      "Early layers receive tiny updates and learn very slowly.",
      "ReLU helps preserve gradient magnitude for positive inputs.",
      "Residual skip connections create a direct gradient highway.",
    ],
  },
  example: {
    label: "Show example",
    icon: Lightbulb,
    prompt: "Give me a concrete numerical example illustrating gradient decay.",
    citedPage: 29,
    highlightLine: 2,
    response:
      "Suppose each layer uses sigmoid, whose maximum derivative is 0.25. Passing an error signal back across 6 layers scales it dramatically:",
    bullets: [
      "Layer 6 → Layer 1 factor: 0.25⁶ = 0.00024 (over 4,000× smaller).",
      "With ReLU (derivative = 1), the same 6-layer chain preserves 1.0⁶ = 1.0.",
      "That difference explains why deep CNNs converged far faster with ReLU.",
    ],
  },
  notes: {
    label: "Revision notes",
    icon: FileCheck2,
    prompt: "Turn pages 28–29 into concise exam revision notes.",
    citedPage: 28,
    highlightLine: 0,
    response:
      "Exam-ready summary distilled directly from Chapter 3, pages 28–29:",
    bullets: [
      "Definition: Exponential decay of backpropagated error signals across deep layers.",
      "Root cause: Repeated multiplication of small derivatives (e.g., σ′(x) ≤ 0.25).",
      "Primary fixes: ReLU/GELU activations, He/Xavier initialization, BatchNorm, ResNets.",
    ],
  },
};

export function AiLearningDemo() {
  const [mode, setMode] = useState<DemoMode>("explain");
  const current = DEMO_CONTENT[mode];
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  // Reversible scroll-linked parallax separation between the two floating panels
  const leftX = useTransform(scrollYProgress, [0, 0.5, 1], prefersReduced ? [0, 0, 0] : [-32, 0, -18]);
  const leftY = useTransform(scrollYProgress, [0, 0.5, 1], prefersReduced ? [0, 0, 0] : [28, 0, -24]);
  const rightX = useTransform(scrollYProgress, [0, 0.5, 1], prefersReduced ? [0, 0, 0] : [32, 0, 18]);
  const rightY = useTransform(scrollYProgress, [0, 0.5, 1], prefersReduced ? [0, 0, 0] : [44, 0, -32]);

  return (
    <section
      ref={sectionRef}
      className="relative mx-auto max-w-7xl px-5 sm:px-8 py-24 md:py-32 border-t border-[var(--border)]"
    >
      {/* Subtle radial glow behind the floating workspace cards */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[58%] -z-10 h-[420px] w-[min(860px,100vw)] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-55 blur-3xl"
        style={{
          background: "radial-gradient(ellipse at center, var(--accent-glow) 0%, transparent 68%)",
        }}
      />

      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-14">
        <div className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[var(--accent)]">
            Grounded AI tutoring
          </p>
          <h2 className="mt-4 font-display text-[clamp(2rem,4vw,3.25rem)] font-bold leading-[1.06] tracking-[-0.035em] text-[var(--fg)]">
            Answers anchored to the exact page you are reading.
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {(Object.keys(DEMO_CONTENT) as DemoMode[]).map((key) => {
            const item = DEMO_CONTENT[key];
            const Icon = item.icon;
            const active = mode === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setMode(key)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition-all cursor-pointer",
                  active
                    ? "bg-[var(--fg)] text-[var(--bg)] shadow-sm"
                    : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)] hover:text-[var(--fg)]"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Two independent floating cards with subtle rotation, 3D tilt, ambient float & scroll convergence */}
      <div className="grid gap-6 lg:grid-cols-12 hero-perspective items-stretch">
        {/* Floating PDF page card */}
        <motion.div
          style={{ x: leftX, y: leftY }}
          className="lg:col-span-6"
        >
          <FloatingSectionCard
            baseRotate={-1.35}
            floatY={6.5}
            floatRotate={0.45}
            floatDuration={8.2}
            delay={0.1}
            tiltIntensity={5}
            parallaxStrength={18}
            hoverScale={1.018}
            className="bg-[var(--bg-subtle)]"
          >
            <div className="flex h-full flex-col justify-between p-6 sm:p-8">
              <div>
                <div className="flex items-center justify-between gap-2 pb-4 mb-5 border-b border-[var(--border)]">
                  <span className="truncate min-w-0 font-mono text-[11px] text-[var(--fg-muted)]">
                    Deep_Learning_Fundamentals.pdf
                  </span>
                  <span className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full bg-[var(--surface)] border border-[var(--border)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--fg)]">
                    Page {current.citedPage} / 64
                  </span>
                </div>

                <p className="font-display text-lg font-bold tracking-tight text-[var(--fg)]">
                  3.4 Vanishing Gradients in Deep Networks
                </p>
                <div className="mt-4 space-y-3 text-[13.5px] leading-relaxed text-[var(--fg-secondary)]">
                  <p
                    className={cn(
                      "rounded-lg px-2.5 py-1.5 -mx-2.5 transition-colors duration-300",
                      current.highlightLine === 0 && "bg-[var(--accent-soft)] text-[var(--fg)] border-l-2 border-[var(--accent)]"
                    )}
                  >
                    In multi-layer perceptrons trained via backpropagation, gradient values propagate backward from the output layer using repeated application of the chain rule.
                  </p>
                  <p
                    className={cn(
                      "rounded-lg px-2.5 py-1.5 -mx-2.5 transition-colors duration-300",
                      current.highlightLine === 1 && "bg-[var(--accent-soft)] text-[var(--fg)] border-l-2 border-[var(--accent)]"
                    )}
                  >
                    When saturating nonlinearities such as sigmoid are stacked, their derivatives remain bounded above by 0.25, causing early-layer gradients to shrink exponentially toward zero.
                  </p>
                  <p
                    className={cn(
                      "rounded-lg px-2.5 py-1.5 -mx-2.5 transition-colors duration-300",
                      current.highlightLine === 2 && "bg-[var(--accent-soft)] text-[var(--fg)] border-l-2 border-[var(--accent)]"
                    )}
                  >
                    Across six consecutive layers, (0.25)⁶ attenuates the gradient below 0.0003. Replacing sigmoid with ReLU or introducing residual skip paths mitigates this decay significantly.
                  </p>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between text-[11px] text-[var(--fg-muted)]">
                <span>Text selection &amp; highlighting enabled</span>
                <span className="font-medium text-[var(--accent)]">Active reading · 2m 14s</span>
              </div>
            </div>
          </FloatingSectionCard>
        </motion.div>

        {/* Floating AI chat panel card */}
        <motion.div
          style={{ x: rightX, y: rightY }}
          className="lg:col-span-6"
        >
          <FloatingSectionCard
            baseRotate={1.35}
            floatY={7.5}
            floatRotate={0.5}
            floatDuration={7.6}
            delay={0.28}
            tiltIntensity={5}
            parallaxStrength={-16}
            hoverScale={1.018}
          >
            <div className="flex h-full flex-col justify-between p-6 sm:p-7">
              <div>
                <div className="flex items-center justify-between pb-4 mb-5 border-b border-[var(--border)]">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                      <Sparkles className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-sm font-semibold text-[var(--fg)]">StudyAI Tutor</span>
                  </div>
                  <span className="font-mono text-[10.5px] text-[var(--fg-muted)]">
                    Cited from PDF
                  </span>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={mode}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                    className="space-y-4"
                  >
                    <div className="flex justify-end">
                      <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-[var(--fg)] px-4 py-2.5 text-[13px] text-[var(--bg)] leading-snug">
                        {current.prompt}
                      </div>
                    </div>

                    <div className="rounded-2xl rounded-bl-sm bg-[var(--bg-subtle)] border border-[var(--border)] p-4 text-[13px] leading-relaxed text-[var(--fg-secondary)]">
                      <p className="text-[var(--fg)]">{current.response}</p>
                      <ul className="mt-3 space-y-1.5 list-disc pl-4">
                        {current.bullets.map((b) => (
                          <li key={b}>{b}</li>
                        ))}
                      </ul>
                      <div className="mt-4 flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-md bg-[var(--surface)] border border-[var(--border)] px-2 py-1 text-[11px] font-medium text-[var(--accent)]">
                          <BookOpen className="h-3 w-3" />
                          Jump to Page {current.citedPage}
                        </span>
                        <span className="text-[11px] text-[var(--fg-muted)]">
                          Similarity 0.91
                        </span>
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="mt-5 flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] px-4 py-2">
                <span className="flex-1 text-xs text-[var(--fg-muted)]">
                  Ask a follow-up question or paste highlighted text…
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--accent)] text-white">
                  <Send className="h-3.5 w-3.5" />
                </span>
              </div>
            </div>
          </FloatingSectionCard>
        </motion.div>
      </div>
    </section>
  );
}
