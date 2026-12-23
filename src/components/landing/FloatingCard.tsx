"use client";

import React from "react";
import {
  motion,
  useTransform,
  useReducedMotion,
  type MotionValue,
} from "framer-motion";
import { cn } from "@/lib/utils";

export interface FloatingCardConfig {
  id: string;
  className: string;
  initialOffset: { x: number; y: number };
  rotate: number;
  scale?: number;
  delay: number;
  floatDuration: number;
  floatY?: number;
  floatRotate?: number;
  depth: number; // pointer parallax intensity
  zIndex?: number;
  scrollRange?: [number, number];
  scrollTo: {
    x: number;
    y: number;
    rotate: number;
    scale: number;
  };
  fadeOutRange?: [number, number];
}

interface FloatingCardProps {
  config: FloatingCardConfig;
  scrollYProgress: MotionValue<number>;
  mouseX: MotionValue<number>;
  mouseY: MotionValue<number>;
  children: React.ReactNode;
}

export function FloatingCard({
  config,
  scrollYProgress,
  mouseX,
  mouseY,
  children,
}: FloatingCardProps) {
  const prefersReduced = useReducedMotion();
  const [sStart, sEnd] = config.scrollRange ?? [0, 0.92];
  const [fStart, fEnd] = config.fadeOutRange ?? [0.52, 0.98];

  const scrollX = useTransform(scrollYProgress, [sStart, sEnd], [0, prefersReduced ? 0 : config.scrollTo.x]);
  const scrollY = useTransform(scrollYProgress, [sStart, sEnd], [0, prefersReduced ? 0 : config.scrollTo.y]);
  const scrollRotate = useTransform(
    scrollYProgress,
    [sStart, sEnd],
    [0, prefersReduced ? 0 : config.scrollTo.rotate]
  );
  const scrollScale = useTransform(
    scrollYProgress,
    [sStart, sEnd],
    [1, prefersReduced ? 1 : config.scrollTo.scale]
  );
  const scrollOpacity = useTransform(
    scrollYProgress,
    [fStart, fEnd],
    [1, prefersReduced ? 1 : 0]
  );

  const parallaxX = useTransform(mouseX, (v) => (prefersReduced ? 0 : v * config.depth * 18));
  const parallaxY = useTransform(mouseY, (v) => (prefersReduced ? 0 : v * config.depth * 14));

  const floatY = prefersReduced ? 0 : config.floatY ?? 7;
  const floatRot = prefersReduced ? 0 : config.floatRotate ?? 0.65;

  return (
    <motion.div
      style={{
        zIndex: config.zIndex ?? 10,
        x: scrollX,
        y: scrollY,
        rotate: scrollRotate,
        scale: scrollScale,
        opacity: scrollOpacity,
      }}
      className={cn("absolute pointer-events-auto", config.className)}
    >
      {/* Pointer parallax layer */}
      <motion.div style={{ x: parallaxX, y: parallaxY }}>
        {/* Entrance animation layer */}
        <motion.div
          initial={
            prefersReduced
              ? { opacity: 1, x: 0, y: 0, rotate: config.rotate, scale: config.scale ?? 1 }
              : {
                  opacity: 0,
                  x: config.initialOffset.x,
                  y: config.initialOffset.y,
                  rotate: config.rotate * 1.35,
                  scale: (config.scale ?? 1) * 0.9,
                }
          }
          animate={{
            opacity: 1,
            x: 0,
            y: 0,
            rotate: config.rotate,
            scale: config.scale ?? 1,
          }}
          transition={{
            duration: 0.95,
            delay: config.delay,
            ease: [0.16, 1, 0.3, 1],
          }}
        >
          {/* Continuous subtle ambient float layer */}
          <motion.div
            animate={
              prefersReduced
                ? undefined
                : {
                    y: [-floatY, floatY, -floatY],
                    rotate: [-floatRot, floatRot, -floatRot],
                  }
            }
            transition={{
              duration: config.floatDuration,
              repeat: Infinity,
              ease: "easeInOut",
              delay: config.delay * 0.4,
            }}
            whileHover={
              prefersReduced
                ? undefined
                : {
                    scale: 1.035,
                    rotate: 0,
                    transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
                  }
            }
            className="floating-ui-card rounded-2xl overflow-hidden transition-[border-color,box-shadow] duration-300"
          >
            {children}
          </motion.div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
