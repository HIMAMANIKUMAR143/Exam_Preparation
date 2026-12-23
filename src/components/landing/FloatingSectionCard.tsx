"use client";

import React, { useRef } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
} from "framer-motion";
import { cn } from "@/lib/utils";

interface FloatingSectionCardProps {
  children: React.ReactNode;
  className?: string;
  baseRotate?: number;
  floatY?: number;
  floatRotate?: number;
  floatDuration?: number;
  delay?: number;
  tiltIntensity?: number;
  hoverScale?: number;
}

/**
 * Reusable HeyKivi-inspired floating UI card wrapper for landing page sections.
 * Provides:
 * - Subtle continuous ambient floating motion
 * - Smooth 3D pointer-tracking tilt/parallax (GPU transform only, zero re-renders)
 * - Tactile hover straightening & shadow elevation
 * - Full respects for prefers-reduced-motion
 */
export function FloatingSectionCard({
  children,
  className,
  baseRotate = 0,
  floatY = 5,
  floatRotate = 0.45,
  floatDuration = 7.5,
  delay = 0,
  tiltIntensity = 6,
  hoverScale = 1.022,
}: FloatingSectionCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const smoothX = useSpring(rawX, { stiffness: 160, damping: 24, mass: 0.4 });
  const smoothY = useSpring(rawY, { stiffness: 160, damping: 24, mass: 0.4 });

  const rotateX = useTransform(smoothY, [-0.5, 0.5], prefersReduced ? [0, 0] : [tiltIntensity, -tiltIntensity]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], prefersReduced ? [0, 0] : [-tiltIntensity, tiltIntensity]);
  const glowX = useTransform(smoothX, [-0.5, 0.5], ["20%", "80%"]);
  const glowY = useTransform(smoothY, [-0.5, 0.5], ["20%", "80%"]);

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (prefersReduced || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    rawX.set((e.clientX - rect.left) / rect.width - 0.5);
    rawY.set((e.clientY - rect.top) / rect.height - 0.5);
  }

  function handleMouseLeave() {
    rawX.set(0);
    rawY.set(0);
  }

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="hero-perspective h-full"
    >
      <motion.div
        animate={
          prefersReduced
            ? undefined
            : {
                y: [-floatY, floatY, -floatY],
                rotate: [baseRotate - floatRotate, baseRotate + floatRotate, baseRotate - floatRotate],
              }
        }
        transition={{
          duration: floatDuration,
          repeat: Infinity,
          ease: "easeInOut",
          delay,
        }}
        whileHover={
          prefersReduced
            ? undefined
            : {
                scale: hoverScale,
                rotate: 0,
                transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
              }
        }
        style={{
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
        }}
        className={cn(
          "relative floating-ui-card h-full rounded-3xl overflow-hidden group/float transition-[border-color,box-shadow] duration-300",
          className
        )}
      >
        {/* Subtle cursor-following specular sheen */}
        <motion.div
          aria-hidden="true"
          style={{
            background: useTransform(
              [glowX, glowY],
              ([gx, gy]) =>
                `radial-gradient(340px circle at ${gx} ${gy}, var(--accent-soft), transparent 70%)`
            ),
          }}
          className="pointer-events-none absolute inset-0 opacity-0 group-hover/float:opacity-100 transition-opacity duration-300"
        />
        <div className="relative z-10 h-full">{children}</div>
      </motion.div>
    </div>
  );
}
