"use client";

import { useCallback, useEffect, useRef } from "react";

interface UseSessionPersistenceOptions {
  documentId: string;
  pageNumber: number;
  conversationId: string | null;
  enabled: boolean;
}

/**
 * Continuously persists active study session anchor (document, page, conversation)
 * so closing the browser restores the learner directly where they left off.
 */
export function useSessionPersistence({
  documentId,
  pageNumber,
  conversationId,
  enabled,
}: UseSessionPersistenceOptions) {
  const sessionIdRef = useRef<string | null>(null);
  const deltaSecondsRef = useRef(0);
  const stateRef = useRef({ pageNumber, conversationId });
  stateRef.current = { pageNumber, conversationId };

  const persist = useCallback(
    async (ending = false, useBeacon = false) => {
      if (!enabled || !documentId) return;
      const delta = deltaSecondsRef.current;
      deltaSecondsRef.current = 0;

      const payload = JSON.stringify({
        sessionId: sessionIdRef.current,
        documentId,
        pageNumber: stateRef.current.pageNumber,
        conversationId: stateRef.current.conversationId,
        deltaSeconds: delta,
        ending,
      });

      if (useBeacon && typeof navigator !== "undefined" && navigator.sendBeacon) {
        navigator.sendBeacon(
          "/api/sessions",
          new Blob([payload], { type: "application/json" })
        );
        return;
      }

      try {
        const res = await fetch("/api/sessions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
        });
        if (res.ok) {
          const data = await res.json();
          if (data.sessionId) sessionIdRef.current = data.sessionId;
        }
      } catch {
        deltaSecondsRef.current += delta;
      }
    },
    [documentId, enabled]
  );

  // Save on page change
  useEffect(() => {
    if (!enabled || !documentId) return;
    persist(false, false);
  }, [documentId, pageNumber, conversationId, enabled, persist]);

  // Periodic 20s heartbeat + lifecycle handlers
  useEffect(() => {
    if (!enabled || !documentId) return;
    const timer = window.setInterval(() => {
      persist(false, false);
    }, 20000);

    const onVisibility = () => {
      if (document.visibilityState === "hidden") persist(false, true);
    };
    const onPageHide = () => persist(true, true);

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      persist(true, true);
    };
  }, [documentId, enabled, persist]);

  const addSessionSecond = useCallback((delta = 1) => {
    deltaSecondsRef.current += delta;
  }, []);

  return { addSessionSecond, persist };
}
