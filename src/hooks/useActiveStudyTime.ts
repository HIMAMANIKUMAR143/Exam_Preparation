"use client";

import { useEffect, useRef, useState } from "react";

interface UseActiveStudyTimeOptions {
  enabled: boolean;
  idleTimeoutMs?: number;
  onTick?: (secondsDelta: number) => void;
}

/**
 * Counts strictly active, focused, non-idle reading time.
 * Excludes background tabs (Page Visibility API), unfocused windows (blur),
 * and idle periods with no pointer/keyboard/scroll activity.
 */
export function useActiveStudyTime({
  enabled,
  idleTimeoutMs = 45000,
  onTick,
}: UseActiveStudyTimeOptions) {
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [isTracking, setIsTracking] = useState(false);

  const lastActivityRef = useRef<number>(Date.now());
  const windowFocusedRef = useRef<boolean>(true);
  const tabVisibleRef = useRef<boolean>(true);
  const onTickRef = useRef(onTick);
  onTickRef.current = onTick;

  useEffect(() => {
    if (!enabled) {
      setIsTracking(false);
      return;
    }

    const markActive = () => {
      lastActivityRef.current = Date.now();
    };
    const onVisibility = () => {
      tabVisibleRef.current = document.visibilityState === "visible";
      if (tabVisibleRef.current) markActive();
    };
    const onFocus = () => {
      windowFocusedRef.current = true;
      markActive();
    };
    const onBlur = () => {
      windowFocusedRef.current = false;
    };

    window.addEventListener("pointermove", markActive, { passive: true });
    window.addEventListener("pointerdown", markActive, { passive: true });
    window.addEventListener("keydown", markActive, { passive: true });
    window.addEventListener("scroll", markActive, { passive: true });
    window.addEventListener("focus", onFocus);
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVisibility);

    tabVisibleRef.current = document.visibilityState === "visible";
    windowFocusedRef.current = document.hasFocus();

    const interval = window.setInterval(() => {
      const idleMs = Date.now() - lastActivityRef.current;
      const active = tabVisibleRef.current && windowFocusedRef.current && idleMs < idleTimeoutMs;
      setIsTracking(active);
      if (active) {
        setSessionSeconds((prev) => prev + 1);
        onTickRef.current?.(1);
      }
    }, 1000);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("pointermove", markActive);
      window.removeEventListener("pointerdown", markActive);
      window.removeEventListener("keydown", markActive);
      window.removeEventListener("scroll", markActive);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enabled, idleTimeoutMs]);

  return { sessionSeconds, isTracking };
}
