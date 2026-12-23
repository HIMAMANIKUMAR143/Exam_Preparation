"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, AlertCircle } from "lucide-react";

interface PdfCanvasViewerProps {
  fileUrl: string | null;
  pageNumber: number;
  zoom: number;
  fallbackText?: string;
  onDocumentLoaded?: (numPages: number) => void;
  onTextSelected?: (text: string) => void;
}

type PdfDocProxy = {
  numPages: number;
  getPage: (n: number) => Promise<{
    getViewport: (opts: { scale: number }) => { width: number; height: number };
    render: (ctx: { canvasContext: CanvasRenderingContext2D; viewport: { width: number; height: number } }) => { promise: Promise<void>; cancel: () => void };
  }>;
  destroy?: () => Promise<void>;
};

export function PdfCanvasViewer({
  fileUrl,
  pageNumber,
  zoom,
  fallbackText,
  onDocumentLoaded,
  onTextSelected,
}: PdfCanvasViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const docRef = useRef<PdfDocProxy | null>(null);
  const [loading, setLoading] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [pdfReady, setPdfReady] = useState(false);

  // Load PDF document via pdfjs-dist using local static worker
  useEffect(() => {
    if (!fileUrl) return;
    let cancelled = false;
    setLoading(true);
    setRenderError(null);
    setPdfReady(false);

    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        const loadingTask = pdfjs.getDocument(fileUrl);
        const doc = (await loadingTask.promise) as unknown as PdfDocProxy;
        if (cancelled) {
          await doc.destroy?.();
          return;
        }
        docRef.current = doc;
        setPdfReady(true);
        onDocumentLoaded?.(doc.numPages);
      } catch (err) {
        if (!cancelled) {
          setRenderError(err instanceof Error ? err.message : "Could not load PDF file.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      docRef.current?.destroy?.();
      docRef.current = null;
    };
  }, [fileUrl, onDocumentLoaded]);

  // Render active page at current zoom
  useEffect(() => {
    if (!pdfReady || !docRef.current || !canvasRef.current) return;
    let renderTask: { promise: Promise<void>; cancel: () => void } | null = null;
    let cancelled = false;

    (async () => {
      try {
        const safePage = Math.min(docRef.current!.numPages, Math.max(1, pageNumber));
        const page = await docRef.current!.getPage(safePage);
        if (cancelled || !canvasRef.current) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale: zoom * 1.25 });
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        renderTask = page.render({ canvasContext: ctx, viewport });
        await renderTask.promise;
      } catch {
        // Ignore cancelled renders on rapid zoom/page switching
      }
    })();

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [pdfReady, pageNumber, zoom]);

  function handleMouseUp() {
    const selected = window.getSelection()?.toString().trim();
    if (selected && selected.length >= 6) {
      onTextSelected?.(selected);
    }
  }

  if (renderError || !fileUrl) {
    return (
      <div
        onMouseUp={handleMouseUp}
        className="mx-auto w-full max-w-2xl rounded-2xl surface-card p-8 sm:p-10 text-left"
      >
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-[var(--border)]">
          <span className="font-mono text-xs text-[var(--fg-muted)]">
            Page {pageNumber} (Extracted Text View)
          </span>
          {renderError && (
            <span className="inline-flex items-center gap-1 text-xs text-[var(--warning)]">
              <AlertCircle className="h-3.5 w-3.5" />
              Preview fallback
            </span>
          )}
        </div>
        <div className="whitespace-pre-wrap text-sm leading-[1.85] text-[var(--fg-secondary)] select-text">
          {fallbackText || "No text available on this page."}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4">
      {loading && (
        <div className="flex items-center gap-2 py-16 text-sm text-[var(--fg-muted)]">
          <Loader2 className="h-4 w-4 animate-spin" />
          Rendering PDF page {pageNumber}…
        </div>
      )}
      <div className="rounded-xl overflow-hidden shadow-[var(--card-shadow)] border border-[var(--border)] bg-white">
        <canvas ref={canvasRef} className="block max-w-full" />
      </div>

      {/* Accessible selectable excerpt panel underneath for crisp selection & highlighting */}
      {fallbackText && (
        <details className="w-full max-w-3xl rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-xs">
          <summary className="cursor-pointer font-medium text-[var(--fg-secondary)] hover:text-[var(--fg)]">
            Selectable text from page {pageNumber} (highlight to ask AI or save note)
          </summary>
          <p
            onMouseUp={handleMouseUp}
            className="mt-3 whitespace-pre-wrap leading-relaxed text-[var(--fg-secondary)] select-text border-t border-[var(--border)] pt-3"
          >
            {fallbackText}
          </p>
        </details>
      )}
    </div>
  );
}
