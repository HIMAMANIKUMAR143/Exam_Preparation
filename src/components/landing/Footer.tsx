"use client";

import { useRef } from "react";
import Link from "next/link";
import {
  motion,
  useScroll,
  useTransform,
  useMotionValue,
  useSpring,
  useReducedMotion,
} from "framer-motion";
import { ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { buttonVariants } from "@/components/ui/button";
import { FloatingSectionCard } from "./FloatingSectionCard";
import {
  QuizPerformanceCard,
  LearningProgressCard,
  StudyTimeCard,
  PdfPreviewCard,
} from "./HeroCards";
import { cn } from "@/lib/utils";

const CTA_CARDS = [
  {
    id: "cta-progress",
    className: "hidden lg:block left-[-2%] xl:left-[3%] top-[8%]",
    baseRotate: -6,
    floatDuration: 8.1,
    floatY: 6,
    depth: 0.9,
    scrollFrom: { x: -46, y: 24 },
    scale: 0.84,
    content: <LearningProgressCard />,
  },
  {
    id: "cta-quiz",
    className: "hidden lg:block left-[1%] xl:left-[6%] bottom-[8%]",
    baseRotate: 5,
    floatDuration: 7.4,
    floatY: 7,
    depth: 1.05,
    scrollFrom: { x: -38, y: -22 },
    scale: 0.86,
    content: <QuizPerformanceCard />,
  },
  {
    id: "cta-preview",
    className: "hidden lg:block right-[-1%] xl:right-[4%] top-[10%]",
    baseRotate: 5.5,
    floatDuration: 8.6,
    floatY: 6.5,
    depth: 0.95,
    scrollFrom: { x: 48, y: 22 },
    scale: 0.85,
    content: <PdfPreviewCard />,
  },
  {
    id: "cta-time",
    className: "hidden lg:block right-[1%] xl:right-[6%] bottom-[8%]",
    baseRotate: -4.5,
    floatDuration: 7.8,
    floatY: 7,
    depth: 1.0,
    scrollFrom: { x: 42, y: -24 },
    scale: 0.86,
    content: <StudyTimeCard />,
  },
];

function CtaFloatingOrb({
  card,
  scrollYProgress,
  mouseX,
  mouseY,
}: {
  card: (typeof CTA_CARDS)[number];
  scrollYProgress: ReturnType<typeof useScroll>["scrollYProgress"];
  mouseX: ReturnType<typeof useSpring>;
  mouseY: ReturnType<typeof useSpring>;
}) {
  const prefersReduced = useReducedMotion();
  const scrollX = useTransform(
    scrollYProgress,
    [0, 0.55, 1],
    prefersReduced ? [0, 0, 0] : [card.scrollFrom.x, 0, -card.scrollFrom.x * 0.45]
  );
  const scrollY = useTransform(
    scrollYProgress,
    [0, 0.55, 1],
    prefersReduced ? [0, 0, 0] : [card.scrollFrom.y, 0, -card.scrollFrom.y * 0.45]
  );
  const pX = useTransform(mouseX, (v) => (prefersReduced ? 0 : v * card.depth * 18));
  const pY = useTransform(mouseY, (v) => (prefersReduced ? 0 : v * card.depth * 14));

  return (
    <motion.div
      style={{ x: scrollX, y: scrollY, scale: card.scale }}
      className={cn("absolute z-10 pointer-events-auto", card.className)}
    >
      <motion.div style={{ x: pX, y: pY }}>
        <FloatingSectionCard
          baseRotate={card.baseRotate}
          floatY={card.floatY}
          floatRotate={0.55}
          floatDuration={card.floatDuration}
          tiltIntensity={6}
          hoverScale={1.06}
          className="rounded-2xl"
        >
          {card.content}
        </FloatingSectionCard>
      </motion.div>
    </motion.div>
  );
}

export function FinalCtaAndFooter() {
  const ctaRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ctaRef,
    offset: ["start end", "end start"],
  });

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const mouseX = useSpring(rawX, { stiffness: 90, damping: 22, mass: 0.5 });
  const mouseY = useSpring(rawY, { stiffness: 90, damping: 22, mass: 0.5 });

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (prefersReduced || !ctaRef.current) return;
    const rect = ctaRef.current.getBoundingClientRect();
    rawX.set(((e.clientX - rect.left) / rect.width - 0.5) * 2);
    rawY.set(((e.clientY - rect.top) / rect.height - 0.5) * 2);
  }

  function handleMouseLeave() {
    rawX.set(0);
    rawY.set(0);
  }

  return (
    <>
      <section className="relative mx-auto max-w-7xl px-5 sm:px-8 py-24 md:py-32 border-t border-[var(--border)]">
        <div
          ref={ctaRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className="relative overflow-hidden rounded-[32px] surface-card px-6 py-24 sm:px-12 sm:py-28 lg:py-32 text-center hero-perspective"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[360px] w-[min(680px,100vw)] rounded-full blur-3xl opacity-65"
            style={{
              background:
                "radial-gradient(ellipse at center, var(--accent-glow) 0%, transparent 70%)",
            }}
          />

          {/* Floating miniature UI cards flanking the finale CTA */}
          {CTA_CARDS.map((card) => (
            <CtaFloatingOrb
              key={card.id}
              card={card}
              scrollYProgress={scrollYProgress}
              mouseX={mouseX}
              mouseY={mouseY}
            />
          ))}

          <div className="relative z-20 mx-auto max-w-xl">
            <h2 className="font-display text-[clamp(2.1rem,4.5vw,3.55rem)] font-bold leading-[1.04] tracking-[-0.04em] text-[var(--fg)]">
              Your PDFs have more to teach. Start learning.
            </h2>
            <p className="mt-5 text-[16px] text-[var(--fg-secondary)] max-w-md mx-auto">
              Upload your first document and experience grounded explanations with honest progress tracking.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/signup"
                className={cn(
                  buttonVariants({ variant: "default", size: "lg" }),
                  "px-8 gap-2"
                )}
              >
                Start Learning for Free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className={cn(buttonVariants({ variant: "secondary", size: "lg" }), "px-7")}
              >
                Sign In
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[var(--border)] bg-[var(--bg)]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 py-14">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <BrandLogo />
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-[var(--fg-secondary)]">
                An AI-powered PDF learning platform built for deep reading, cited understanding, and honest progress tracking.
              </p>
            </div>

            <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8 text-sm">
              <div>
                <p className="font-semibold text-[var(--fg)] mb-3">Product</p>
                <ul className="space-y-2.5 text-[var(--fg-secondary)]">
                  <li>
                    <a href="#features" className="hover:text-[var(--fg)] transition-colors">
                      Features
                    </a>
                  </li>
                  <li>
                    <a href="#how-it-works" className="hover:text-[var(--fg)] transition-colors">
                      How It Works
                    </a>
                  </li>
                  <li>
                    <a href="#analytics" className="hover:text-[var(--fg)] transition-colors">
                      Analytics
                    </a>
                  </li>
                  <li>
                    <Link href="/dashboard" prefetch={false} className="hover:text-[var(--fg)] transition-colors">
                      Dashboard
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <p className="font-semibold text-[var(--fg)] mb-3">Company</p>
                <ul className="space-y-2.5 text-[var(--fg-secondary)]">
                  <li>
                    <a href="#how-it-works" className="hover:text-[var(--fg)] transition-colors">
                      About
                    </a>
                  </li>
                  <li>
                    <a href="mailto:hello@studyai.app" className="hover:text-[var(--fg)] transition-colors">
                      Contact
                    </a>
                  </li>
                </ul>
              </div>

              <div>
                <p className="font-semibold text-[var(--fg)] mb-3">Legal</p>
                <ul className="space-y-2.5 text-[var(--fg-secondary)]">
                  <li>
                    <Link href="/privacy" prefetch={false} className="hover:text-[var(--fg)] transition-colors">
                      Privacy
                    </Link>
                  </li>
                  <li>
                    <Link href="/terms" prefetch={false} className="hover:text-[var(--fg)] transition-colors">
                      Terms
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-[var(--border)] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--fg-muted)]">
            <p>© {new Date().getFullYear()} StudyAI. All rights reserved.</p>
            <p>Built with Next.js, Supabase, pgvector &amp; OpenAI.</p>
          </div>
        </div>
      </footer>
    </>
  );
}
