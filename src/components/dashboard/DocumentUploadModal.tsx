"use client";

import { useCallback, useRef, useState } from "react";
import { FileUp, X, Loader2, CheckCircle2, AlertCircle, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn, formatFileSize } from "@/lib/utils";
import type { DocumentProcessingStatus } from "@/types/document";

interface DocumentUploadModalProps {
  open: boolean;
  onClose: () => void;
  onUploaded: (documentId: string) => void;
}

const STAGE_LABELS: Record<DocumentProcessingStatus, string> = {
  uploading: "Uploading PDF securely to storage…",
  extracting: "Extracting pages & preserving page numbers…",
  embedding: "Building semantic embeddings for AI retrieval…",
  ready: "Ready to study!",
  failed: "Processing failed.",
};

export function DocumentUploadModal({ open, onClose, onUploaded }: DocumentUploadModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [status, setStatus] = useState<DocumentProcessingStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleFile = useCallback((file: File | null) => {
    setError(null);
    setStatus(null);
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setError("Please select a valid PDF file (.pdf).");
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setError("PDF exceeds the maximum 50 MB size limit.");
      return;
    }
    setSelectedFile(file);
    setTitle(file.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").trim());
  }, []);

  if (!open) return null;

  async function handleUpload() {
    if (!selectedFile) return;
    setBusy(true);
    setError(null);
    setStatus("uploading");

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("title", title.trim() || selectedFile.name);

      const stageTimer1 = window.setTimeout(() => setStatus("extracting"), 750);
      const stageTimer2 = window.setTimeout(() => setStatus("embedding"), 1700);

      const res = await fetch("/api/documents/upload", {
        method: "POST",
        body: formData,
      });

      window.clearTimeout(stageTimer1);
      window.clearTimeout(stageTimer2);

      const data = await res.json();
      if (!res.ok) {
        setStatus("failed");
        setError(data.error || "Upload failed. Ensure Supabase is configured and you are signed in.");
        setBusy(false);
        return;
      }

      if (data.duplicate) {
        setStatus("ready");
        onUploaded(data.document.id);
        setBusy(false);
        onClose();
        return;
      }

      setStatus("ready");
      window.setTimeout(() => {
        setBusy(false);
        setSelectedFile(null);
        setTitle("");
        setStatus(null);
        onUploaded(data.document.id);
        onClose();
      }, 650);
    } catch (err) {
      setStatus("failed");
      setError(err instanceof Error ? err.message : "Network error while uploading.");
      setBusy(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Upload PDF document"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-lg rounded-3xl surface-card p-6 sm:p-7 relative">
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          aria-label="Close upload dialog"
          className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-full hover:bg-[var(--surface-muted)] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <h2 className="font-display text-xl font-bold tracking-tight text-[var(--fg)]">
          Upload a PDF
        </h2>
        <p className="mt-1 text-sm text-[var(--fg-secondary)]">
          Text is extracted page-by-page and indexed for grounded AI tutoring.
        </p>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            handleFile(e.dataTransfer.files?.[0] ?? null);
          }}
          onClick={() => !busy && inputRef.current?.click()}
          className={cn(
            "mt-5 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors cursor-pointer",
            dragActive
              ? "border-[var(--accent)] bg-[var(--accent-soft)]"
              : "border-[var(--border-strong)] bg-[var(--bg-subtle)] hover:border-[var(--accent)]/60"
          )}
        >
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
          />
          {selectedFile ? (
            <div className="flex flex-col items-center gap-2">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
                <FileText className="h-5 w-5" />
              </span>
              <p className="text-sm font-medium text-[var(--fg)] max-w-xs truncate">
                {selectedFile.name}
              </p>
              <p className="text-xs text-[var(--fg-muted)]">{formatFileSize(selectedFile.size)}</p>
            </div>
          ) : (
            <>
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--surface)] border border-[var(--border)] text-[var(--accent)] mb-3">
                <FileUp className="h-5 w-5" />
              </span>
              <p className="text-sm font-medium text-[var(--fg)]">
                Drag and drop your PDF here
              </p>
              <p className="mt-1 text-xs text-[var(--fg-muted)]">
                or click to browse · Max 50 MB
              </p>
            </>
          )}
        </div>

        {selectedFile && (
          <div className="mt-4">
            <label htmlFor="doc-title-input" className="block text-xs font-medium text-[var(--fg-secondary)] mb-1.5">
              Document title
            </label>
            <input
              id="doc-title-input"
              type="text"
              value={title}
              disabled={busy}
              onChange={(e) => setTitle(e.target.value)}
              className="h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 text-sm text-[var(--fg)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
            />
          </div>
        )}

        {status && (
          <div className="mt-4 flex items-center gap-2.5 rounded-xl bg-[var(--surface-muted)] px-3.5 py-2.5 text-xs font-medium text-[var(--fg)]">
            {status === "ready" ? (
              <CheckCircle2 className="h-4 w-4 text-[var(--success)] shrink-0" />
            ) : status === "failed" ? (
              <AlertCircle className="h-4 w-4 text-[var(--danger)] shrink-0" />
            ) : (
              <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)] shrink-0" />
            )}
            <span>{STAGE_LABELS[status]}</span>
          </div>
        )}

        {error && (
          <p className="mt-3 rounded-xl bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs text-[var(--danger)]">
            {error}
          </p>
        )}

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant="accent"
            onClick={handleUpload}
            disabled={!selectedFile || busy}
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Upload &amp; Index PDF
          </Button>
        </div>
      </div>
    </div>
  );
}
