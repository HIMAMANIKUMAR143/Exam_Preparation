import Link from "next/link";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { ThemeToggle } from "@/components/landing/ThemeToggle";

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)] ambient-canvas flex flex-col">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 sm:px-8 py-5">
        <Link href="/">
          <BrandLogo />
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex flex-1 items-center justify-center px-5 pb-16 pt-6">
        <div className="w-full max-w-[420px]">
          <div className="mb-8 text-center">
            <h1 className="font-display text-3xl font-bold tracking-[-0.035em] text-[var(--fg)]">
              {title}
            </h1>
            <p className="mt-2 text-sm text-[var(--fg-secondary)]">{subtitle}</p>
          </div>
          <div className="rounded-3xl surface-card p-7 sm:p-8">{children}</div>
          {footer && <div className="mt-6 text-center text-sm text-[var(--fg-secondary)]">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
