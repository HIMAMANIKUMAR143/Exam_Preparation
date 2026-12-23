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
import { ArrowRight, ChevronDown } from "lucide-react";
import { FloatingCardGroup } from "./FloatingCardGroup";
import { AiTutorCard, LearningProgressCard, StudyTimeCard } from "./HeroCards";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function HeroSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });

  // Smooth spring-damped mouse coordinates normalized to [-1, 1]
  const rawMouseX = useMotionValue(0);
  const rawMouseY = useMotionValue(0);
  const mouseX = useSpring(rawMouseX, { stiffness: 90, damping: 22, mass: 0.5 });
  const mouseY = useSpring(rawMouseY, { stiffness: 90, damping: 22, mass: 0.5 });

  // Center headline reversible scroll transition
  const headlineY = useTransform(scrollYProgress, [0, 0.85], [0, prefersReduced ? 0 : -68]);
  const headlineScale = useTransform(scrollYProgress, [0, 0.85], [1, prefersReduced ? 1 : 0.93]);
  const headlineOpacity = useTransform(scrollYProgress, [0.32, 0.88], [1, prefersReduced ? 1 : 0]);
  const scrollHintOpacity = useTransform(scrollYProgress, [0, 0.14], [1, 0]);

  function handleMouseMove(e: React.MouseEvent<HTMLElement>) {
    if (prefersReduced || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    rawMouseX.set(nx);
    rawMouseY.set(ny);
  }

  function handleMouseLeave() {
    rawMouseX.set(0);
    rawMouseY.set(0);
  }

  return (
    <section
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      aria-label="StudyAI Hero"
      className="relative md:h-[175svh] w-full ambient-canvas"
    >
      {/* Pinned sticky frame on desktop/tablet */}
      <div className="md:sticky md:top-0 flex min-h-[100svh] md:h-[100svh] w-full flex-col items-center justify-center overflow-hidden pt-20 pb-14 md:py-0">
        {/* Soft architectural ambient glow behind headline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[520px] w-[min(760px,100vw)] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-70 blur-3xl"
          style={{
            background:
              "radial-gradient(ellipse at center, var(--accent-glow) 0%, transparent 66%)",
          }}
        />

        {/* Floating UI cards around centered headline */}
        <FloatingCardGroup
          scrollYProgress={scrollYProgress}
          mouseX={mouseX}
          mouseY={mouseY}
        />

        {/* Central Headline & CTAs */}
        <motion.div
          style={{
            y: headlineY,
            scale: headlineScale,
            opacity: headlineOpacity,
          }}
          className="relative z-20 mx-auto flex max-w-2xl flex-col items-center px-6 text-center"
        >
          <motion.h1
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.78, ease: [0.16, 1, 0.3, 1] }}
            className="font-display text-[clamp(3.15rem,6.6vw,5.75rem)] font-bold leading-[0.98] tracking-[-0.045em] text-[var(--fg)]"
          >
            Learn Smarter.
            <br />
            <span className="text-[var(--fg-secondary)]">Not Harder.</span>
          </motion.h1>

          <motion.p
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.78, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="mt-6 max-w-md text-[16px] sm:text-[17.5px] leading-relaxed text-[var(--fg-secondary)]"
          >
            Upload your PDFs. Understand every concept. Track your learning automatically.
          </motion.p>

          <motion.div
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.72, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="mt-9 flex flex-wrap items-center justify-center gap-3"
          >
            <Link
              id="hero-start-learning"
              href="/signup"
              className={cn(
                buttonVariants({ variant: "default", size: "lg" }),
                "px-7 gap-2"
              )}
            >
              Start Learning
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              id="hero-explore-features"
              href="#features"
              className={cn(
                buttonVariants({ variant: "secondary", size: "lg" }),
                "px-7"
              )}
            >
              Explore Features
            </a>
          </motion.div>
        </motion.div>

        {/* Mobile simplified card composition */}
        <div className="mt-12 flex md:hidden w-full gap-4 overflow-x-auto px-6 pb-4 snap-x snap-mandatory">
          <div className="floating-ui-card shrink-0 snap-center rounded-2xl">
            <AiTutorCard />
          </div>
          <div className="floating-ui-card shrink-0 snap-center rounded-2xl">
            <LearningProgressCard />
          </div>
          <div className="floating-ui-card shrink-0 snap-center rounded-2xl">
            <StudyTimeCard />
          </div>
        </div>

        {/* Subtle scroll cue */}
        <motion.div
          style={{ opacity: scrollHintOpacity }}
          className="hidden md:flex absolute bottom-7 left-1/2 -translate-x-1/2 z-20 flex-col items-center gap-1 text-[var(--fg-muted)]"
        >
          <span className="text-[11px] font-medium tracking-wide">Scroll to explore</span>
          <motion.div
            animate={prefersReduced ? undefined : { y: [0, 4, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          >
            <ChevronDown className="h-4 w-4" />
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
