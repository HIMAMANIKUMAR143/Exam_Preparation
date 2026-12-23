"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2, MailCheck } from "lucide-react";
import { AuthShell } from "@/components/authentication/AuthShell";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClient();

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!supabase) {
      setError("Password reset emails require Supabase to be configured in Vercel Environment Variables.");
      return;
    }
    setLoading(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/settings`,
    });
    setLoading(false);
    if (resetError) {
      setError(resetError.message);
      return;
    }
    setSent(true);
  }

  return (
    <AuthShell
      title="Reset password"
      subtitle="Enter your account email and we'll send a reset link."
      footer={
        <Link href="/login" className="font-medium text-[var(--accent)] hover:underline">
          Back to Sign In
        </Link>
      }
    >
      {sent ? (
        <div className="text-center space-y-3">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--success-soft)] text-[var(--success)]">
            <MailCheck className="h-5 w-5" />
          </div>
          <p className="text-sm text-[var(--fg-secondary)]">
            Check <strong className="text-[var(--fg)]">{email}</strong> for a secure link to update your password.
          </p>
        </div>
      ) : (
        <form onSubmit={handleReset} className="space-y-4">
          <div>
            <label htmlFor="reset-email" className="block text-xs font-medium text-[var(--fg-secondary)] mb-1.5">
              Email address
            </label>
            <input
              id="reset-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@university.edu"
              className="h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
            />
          </div>
          {error && (
            <p className="rounded-xl bg-[var(--danger-soft)] px-3 py-2 text-xs text-[var(--danger)]">
              {error}
            </p>
          )}
          <Button type="submit" className="w-full h-11 rounded-xl" disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Send Reset Link
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
