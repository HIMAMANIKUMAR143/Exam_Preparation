"use client";

import { useEffect } from "react";
import { motionValue, useSpring, useReducedMotion } from "framer-motion";

// Shared singleton motion values so every floating card across the page
// reacts smoothly to cursor movement anywhere in the viewport with a single listener.
const globalRawX = motionValue(0);
const globalRawY = motionValue(0);

let subscriberCount = 0;

function handlePointerMove(e: PointerEvent) {
  if (e.pointerType === "touch") return;
  const w = window.innerWidth || 1;
  const h = window.innerHeight || 1;
  globalRawX.set((e.clientX / w - 0.5) * 2); // [-1, 1]
  globalRawY.set((e.clientY / h - 0.5) * 2); // [-1, 1]
}

function handlePointerLeave() {
  globalRawX.set(0);
  globalRawY.set(0);
}

/**
 * Tracks normalized global viewport pointer coordinates [-1, 1]
 * with spring smoothing and zero React re-renders per frame.
 */
export function useGlobalPointer(config = { stiffness: 95, damping: 22, mass: 0.45 }) {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (prefersReduced) {
      globalRawX.set(0);
      globalRawY.set(0);
      return;
    }

    subscriberCount += 1;
    if (subscriberCount === 1) {
      window.addEventListener("pointermove", handlePointerMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", handlePointerLeave);
    }

    return () => {
      subscriberCount -= 1;
      if (subscriberCount === 0) {
        window.removeEventListener("pointermove", handlePointerMove);
        document.documentElement.removeEventListener("pointerleave", handlePointerLeave);
      }
    };
  }, [prefersReduced]);

  const x = useSpring(globalRawX, config);
  const y = useSpring(globalRawY, config);

  return { x, y, rawX: globalRawX, rawY: globalRawY, prefersReduced };
}
