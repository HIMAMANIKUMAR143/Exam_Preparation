"use client";

import { Sun, Moon, Monitor, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";
import type { ThemeMode } from "@/components/theme/ThemeProvider";

const THEME_OPTIONS: Array<{ mode: ThemeMode; label: string; description: string; icon: typeof Sun }> = [
  { mode: "light", label: "Light", description: "Warm paper white with crisp shadows", icon: Sun },
  { mode: "dark", label: "Dark", description: "Deep charcoal with soft violet accents", icon: Moon },
  { mode: "system", label: "System", description: "Automatically follow your OS preference", icon: Monitor },
];

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();

  return (
    <AppShell>
      <div className="max-w-3xl">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.035em] text-[var(--fg)]">
          Settings
        </h1>
        <p className="mt-1.5 text-sm text-[var(--fg-secondary)]">
          Personalize appearance and review your workspace privacy controls.
        </p>

        <section className="mt-8 rounded-3xl surface-card p-6 sm:p-7">
          <h2 className="font-display text-lg font-semibold text-[var(--fg)]">Appearance</h2>
          <p className="mt-1 text-xs text-[var(--fg-secondary)]">
            Changes apply immediately across every route without reloading and persist across sessions.
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {THEME_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = theme === opt.mode;
              return (
                <button
                  key={opt.mode}
                  type="button"
                  onClick={() => setTheme(opt.mode)}
                  className={cn(
                    "flex flex-col items-start rounded-2xl border p-4 text-left transition-all cursor-pointer",
                    active
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] shadow-sm"
                      : "border-[var(--border)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)]"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-9 w-9 items-center justify-center rounded-xl mb-3",
                      active ? "bg-[var(--accent)] text-white" : "bg-[var(--surface)] text-[var(--fg)] border border-[var(--border)]"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-semibold text-[var(--fg)]">{opt.label}</span>
                  <span className="mt-1 text-xs text-[var(--fg-secondary)] leading-snug">
                    {opt.description}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="mt-6 rounded-3xl surface-card p-6 sm:p-7">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--success-soft)] text-[var(--success)]">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
                Private document security
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--fg-secondary)]">
                All uploaded PDFs, page text, pgvector embeddings, chat history, highlights, and progress records are protected by Supabase Row Level Security (RLS) scoped strictly to your account. OpenAI API keys remain server-side only.
              </p>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
