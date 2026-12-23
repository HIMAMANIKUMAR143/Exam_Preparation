"use client";

import { useCallback, useEffect, useRef } from "react";
import type { PageLearningStatus, PageProgressRecord } from "@/types/progress";

interface UsePageTrackingOptions {
  documentId: string;
  pageNumber: number;
  enabled: boolean;
  onProgressUpdated?: (record: PageProgressRecord) => void;
}

/**
 * Tracks page visits, flushes accumulated active reading seconds periodically,
 * and saves reliably on page change, visibilitychange, and pagehide (not only beforeunload).
 */
export function usePageTracking({
  documentId,
  pageNumber,
  enabled,
  onProgressUpdated,
}: UsePageTrackingOptions) {
  const bufferedSecondsRef = useRef(0);
  const currentPageRef = useRef(pageNumber);
  const onUpdatedRef = useRef(onProgressUpdated);
  onUpdatedRef.current = onProgressUpdated;

  const flush = useCallback(
    async (page: number, useBeacon = false) => {
      const delta = bufferedSecondsRef.current;
      if (delta <= 0 && !useBeacon) return;
      bufferedSecondsRef.current = 0;

      const payload = JSON.stringify({
        action: "heartbeat",
        documentId,
        pageNumber: page,
        deltaSeconds: delta,
      });

      if (useBeacon && typeof navigator !== "undefined" && navigator.sendBeacon) {
        const blob = new Blob([payload], { type: "application/json" });
        navigator.sendBeacon("/api/progress", blob);
        return;
      }

      try {
        const res = await fetch("/api/progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
        });
        if (res.ok) {
          const data = await res.json();
          if (data.progress) onUpdatedRef.current?.(data.progress);
        }
      } catch {
        // Re-buffer failed delta so it retries on next heartbeat
        bufferedSecondsRef.current += delta;
      }
    },
    [documentId]
  );

  // Record visit whenever pageNumber changes and flush previous page
  useEffect(() => {
    if (!enabled || !documentId) return;
    const prevPage = currentPageRef.current;
    if (prevPage !== pageNumber && bufferedSecondsRef.current > 0) {
      flush(prevPage);
    }
    currentPageRef.current = pageNumber;

    fetch("/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "heartbeat",
        documentId,
        pageNumber,
        isVisit: true,
        deltaSeconds: 0,
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.progress) onUpdatedRef.current?.(data.progress);
      })
      .catch(() => {});
  }, [documentId, pageNumber, enabled, flush]);

  // Periodic 15s flush + visibilitychange / pagehide safety net
  useEffect(() => {
    if (!enabled || !documentId) return;
    const timer = window.setInterval(() => {
      if (bufferedSecondsRef.current >= 5) {
        flush(currentPageRef.current);
      }
    }, 15000);

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        flush(currentPageRef.current, true);
      }
    };
    const onPageHide = () => {
      flush(currentPageRef.current, true);
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      flush(currentPageRef.current, true);
    };
  }, [documentId, enabled, flush]);

  const addActiveSecond = useCallback((delta = 1) => {
    bufferedSecondsRef.current += delta;
  }, []);

  const updateManualStatus = useCallback(
    async (status: PageLearningStatus | null) => {
      const res = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "heartbeat",
          documentId,
          pageNumber: currentPageRef.current,
          manualStatus: status,
          deltaSeconds: bufferedSecondsRef.current,
        }),
      });
      bufferedSecondsRef.current = 0;
      if (res.ok) {
        const data = await res.json();
        if (data.progress) onUpdatedRef.current?.(data.progress);
      }
    },
    [documentId]
  );

  return { addActiveSecond, flush, updateManualStatus };
}
