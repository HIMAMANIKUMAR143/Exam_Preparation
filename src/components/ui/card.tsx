import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl surface-card transition-all duration-200",
        className
      )}
      {...props}
    />
  );
}

export function Badge({
  className,
  variant = "default",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  variant?: "default" | "accent" | "success" | "warning" | "muted";
}) {
  const styles = {
    default: "bg-[var(--surface-muted)] text-[var(--fg-secondary)] border border-[var(--border)]",
    accent: "bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/15",
    success: "bg-[var(--success-soft)] text-[var(--success)] border border-[var(--success)]/15",
    warning: "bg-[var(--warning-soft)] text-[var(--warning)] border border-[var(--warning)]/15",
    muted: "bg-transparent text-[var(--fg-muted)] border border-[var(--border)]",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium tracking-tight",
        styles[variant],
        className
      )}
      {...props}
    />
  );
}
