"use client";

import React from "react";
import { motion, useTransform } from "framer-motion";
import { useGlobalPointer } from "@/hooks/useGlobalPointer";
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
  parallaxStrength?: number;
  hoverScale?: number;
}

/**
 * Reusable HeyKivi-inspired floating UI card wrapper.
 * Reacts continuously to global viewport cursor movement (NOT only on hover):
 * - Smooth parallax translation (x, y) across the screen
 * - Subtle 3D perspective tilt (rotateX, rotateY)
 * - Gentle continuous ambient float
 * - Tactile hover straightening & shadow lift
 * - Full prefers-reduced-motion support
 */
export function FloatingSectionCard({
  children,
  className,
  baseRotate = 0,
  floatY = 5,
  floatRotate = 0.45,
  floatDuration = 7.5,
  delay = 0,
  tiltIntensity = 5,
  parallaxStrength = 14,
  hoverScale = 1.025,
}: FloatingSectionCardProps) {
  const { x: pointerX, y: pointerY, prefersReduced } = useGlobalPointer({
    stiffness: 110,
    damping: 22,
    mass: 0.45,
  });

  // Global cursor-driven translation & 3D tilt (works wherever the cursor moves on the page)
  const moveX = useTransform(
    pointerX,
    [-1, 1],
    prefersReduced ? [0, 0] : [-parallaxStrength, parallaxStrength]
  );
  const moveY = useTransform(
    pointerY,
    [-1, 1],
    prefersReduced ? [0, 0] : [-parallaxStrength * 0.72, parallaxStrength * 0.72]
  );
  const rotateX = useTransform(
    pointerY,
    [-1, 1],
    prefersReduced ? [0, 0] : [tiltIntensity, -tiltIntensity]
  );
  const rotateY = useTransform(
    pointerX,
    [-1, 1],
    prefersReduced ? [0, 0] : [-tiltIntensity, tiltIntensity]
  );

  // Cursor-following subtle specular sheen tied to global viewport position
  const glowX = useTransform(pointerX, [-1, 1], ["15%", "85%"]);
  const glowY = useTransform(pointerY, [-1, 1], ["15%", "85%"]);
  const sheenBg = useTransform(
    [glowX, glowY],
    ([gx, gy]) =>
      `radial-gradient(360px circle at ${gx} ${gy}, var(--accent-soft), transparent 72%)`
  );

  return (
    <div className="hero-perspective h-full">
      {/* Global cursor-driven parallax & 3D tilt layer */}
      <motion.div
        style={{
          x: moveX,
          y: moveY,
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
        }}
        className="h-full will-change-transform"
      >
        {/* Continuous ambient floating & hover straightening layer */}
        <motion.div
          animate={
            prefersReduced
              ? undefined
              : {
                  y: [-floatY, floatY, -floatY],
                  rotate: [
                    baseRotate - floatRotate,
                    baseRotate + floatRotate,
                    baseRotate - floatRotate,
                  ],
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
          className={cn(
            "relative floating-ui-card h-full rounded-3xl overflow-hidden group/float transition-[border-color,box-shadow] duration-300",
            className
          )}
        >
          <motion.div
            aria-hidden="true"
            style={{ background: sheenBg }}
            className="pointer-events-none absolute inset-0 opacity-60 group-hover/float:opacity-100 transition-opacity duration-300"
          />
          <div className="relative z-10 h-full">{children}</div>
        </motion.div>
      </motion.div>
    </div>
  );
}
