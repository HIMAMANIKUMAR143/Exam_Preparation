import Link from "next/link";
import { Navbar } from "@/components/landing/Navbar";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)]">
      <Navbar />
      <main className="mx-auto max-w-3xl px-6 pt-32 pb-24">
        <h1 className="font-display text-4xl font-bold tracking-tight">Terms of Service</h1>
        <p className="mt-3 text-sm text-[var(--fg-muted)]">Last updated: December 2026</p>
        <div className="mt-10 space-y-6 text-sm leading-relaxed text-[var(--fg-secondary)]">
          <p>
            By using StudyAI, you confirm that you have the rights to upload and process the PDF documents you store in your personal workspace.
          </p>
          <p>
            AI-generated explanations, summaries, and quizzes are study aids grounded in your uploaded material. Always verify critical academic or technical conclusions against the cited source pages.
          </p>
          <p>
            Account access, API keys, and storage usage are subject to fair-use limits designed to keep StudyAI fast and reliable for all learners.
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
