import Link from "next/link";
import { Navbar } from "@/components/landing/Navbar";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)]">
      <Navbar />
      <main className="mx-auto max-w-3xl px-6 pt-32 pb-24">
        <h1 className="font-display text-4xl font-bold tracking-tight">Privacy Policy</h1>
        <p className="mt-3 text-sm text-[var(--fg-muted)]">Last updated: December 2026</p>
        <div className="mt-10 space-y-6 text-sm leading-relaxed text-[var(--fg-secondary)]">
          <p>
            StudyAI stores your uploaded PDFs inside private, row-level-security protected storage buckets scoped exclusively to your account ID.
          </p>
          <p>
            Extracted page text and semantic embeddings are used solely to answer your questions, generate quizzes, and compute your personal learning progress. Your documents are never shared across users or used to train third-party foundation models.
          </p>
          <p>
            You may permanently delete any uploaded document, along with its extracted pages, embeddings, conversations, highlights, and progress metrics, at any time from your dashboard.
          </p>
        </div>
        <div className="mt-10">
          <Link href="/" className="text-sm font-medium text-[var(--accent)] hover:underline">
            ← Back to StudyAI
          </Link>
        </div>
      </main>
    </div>
  );
}
