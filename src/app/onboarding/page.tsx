"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Sparkles, TrendingUp, ArrowRight } from "lucide-react";
import { AuthShell } from "@/components/authentication/AuthShell";
import { Button } from "@/components/ui/button";

export default function OnboardingPage() {
  const router = useRouter();

  return (
    <AuthShell
      title="Welcome to StudyAI"
      subtitle="Here is how your workspace helps you master PDFs faster."
    >
      <div className="space-y-4">
        {[
          {
            icon: BookOpen,
            title: "Upload any textbook or paper",
            body: "Exact page numbers are preserved so citations jump right to the source.",
          },
          {
            icon: Sparkles,
            title: "Ask your grounded AI tutor",
            body: "Highlight text, simplify formulas, generate examples, and create quizzes.",
          },
          {
            icon: TrendingUp,
            title: "Honest progress tracking",
            body: "Active reading time, AI interactions, and quiz mastery combine automatically.",
          },
        ].map((step) => {
          const Icon = step.icon;
          return (
            <div
              key={step.title}
              className="flex items-start gap-3.5 rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)] p-4"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                <Icon className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[var(--fg)]">{step.title}</p>
                <p className="mt-0.5 text-xs text-[var(--fg-secondary)] leading-relaxed">
                  {step.body}
                </p>
              </div>
            </div>
          );
        })}

        <Button
          className="mt-4 w-full h-11 rounded-xl gap-2"
          onClick={() => router.push("/dashboard")}
        >
          Go to Dashboard
          <ArrowRight className="h-4 w-4" />
        </Button>
        <div className="text-center">
          <Link href="/" className="text-xs text-[var(--fg-muted)] hover:text-[var(--fg)]">
            Back to landing page
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}
