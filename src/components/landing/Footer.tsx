import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function FinalCtaAndFooter() {
  return (
    <>
      <section className="relative mx-auto max-w-7xl px-5 sm:px-8 py-24 md:py-32 border-t border-[var(--border)]">
        <div className="relative overflow-hidden rounded-[32px] surface-card px-6 py-20 sm:px-12 sm:py-24 text-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 h-[300px] w-[min(600px,100vw)] rounded-full blur-3xl opacity-60"
            style={{
              background:
                "radial-gradient(ellipse at center, var(--accent-glow) 0%, transparent 70%)",
            }}
          />
          <div className="relative z-10 mx-auto max-w-2xl">
            <h2 className="font-display text-[clamp(2.1rem,4.5vw,3.6rem)] font-bold leading-[1.04] tracking-[-0.04em] text-[var(--fg)]">
              Your PDFs have more to teach. Start learning.
            </h2>
            <p className="mt-5 text-[16px] text-[var(--fg-secondary)] max-w-md mx-auto">
              Upload your first document and experience grounded explanations with honest progress tracking.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/signup"
                className={cn(
                  buttonVariants({ variant: "default", size: "lg" }),
                  "px-8 gap-2"
                )}
              >
                Start Learning for Free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className={cn(buttonVariants({ variant: "secondary", size: "lg" }), "px-7")}
              >
                Sign In
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[var(--border)] bg-[var(--bg)]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 py-14">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <BrandLogo />
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-[var(--fg-secondary)]">
                An AI-powered PDF learning platform built for deep reading, cited understanding, and honest progress tracking.
              </p>
            </div>

            <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8 text-sm">
              <div>
                <p className="font-semibold text-[var(--fg)] mb-3">Product</p>
                <ul className="space-y-2.5 text-[var(--fg-secondary)]">
                  <li>
                    <a href="#features" className="hover:text-[var(--fg)] transition-colors">
                      Features
                    </a>
                  </li>
                  <li>
                    <a href="#how-it-works" className="hover:text-[var(--fg)] transition-colors">
                      How It Works
                    </a>
                  </li>
                  <li>
                    <a href="#analytics" className="hover:text-[var(--fg)] transition-colors">
                      Analytics
                    </a>
                  </li>
                  <li>
                    <Link href="/dashboard" prefetch={false} className="hover:text-[var(--fg)] transition-colors">
                      Dashboard
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <p className="font-semibold text-[var(--fg)] mb-3">Company</p>
                <ul className="space-y-2.5 text-[var(--fg-secondary)]">
                  <li>
                    <a href="#how-it-works" className="hover:text-[var(--fg)] transition-colors">
                      About
                    </a>
                  </li>
                  <li>
                    <a href="mailto:hello@studyai.app" className="hover:text-[var(--fg)] transition-colors">
                      Contact
                    </a>
                  </li>
                </ul>
              </div>

              <div>
                <p className="font-semibold text-[var(--fg)] mb-3">Legal</p>
                <ul className="space-y-2.5 text-[var(--fg-secondary)]">
                  <li>
                    <Link href="/privacy" prefetch={false} className="hover:text-[var(--fg)] transition-colors">
                      Privacy
                    </Link>
                  </li>
                  <li>
                    <Link href="/terms" prefetch={false} className="hover:text-[var(--fg)] transition-colors">
                      Terms
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-[var(--border)] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--fg-muted)]">
            <p>© {new Date().getFullYear()} StudyAI. All rights reserved.</p>
            <p>Built with Next.js, Supabase, pgvector &amp; OpenAI.</p>
          </div>
        </div>
      </footer>
    </>
  );
}
