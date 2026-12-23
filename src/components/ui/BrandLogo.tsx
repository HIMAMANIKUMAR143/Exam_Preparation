import { cn } from "@/lib/utils";

export function BrandLogo({
  className,
  showWordmark = true,
  size = "md",
}: {
  className?: string;
  showWordmark?: boolean;
  size?: "sm" | "md";
}) {
  const iconDim = size === "sm" ? "h-7 w-7" : "h-8 w-8";
  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <span
        className={cn(
          "relative flex items-center justify-center rounded-[10px] bg-[var(--fg)] text-[var(--bg)] shadow-sm",
          iconDim
        )}
      >
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 6.5C4 5.12 5.12 4 6.5 4H12.5C15.54 4 18 6.46 18 9.5V19.5C18 19.78 17.78 20 17.5 20H6.5C5.12 20 4 18.88 4 17.5V6.5Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 9.5H13.5M8.5 13H12"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <circle cx="19" cy="6" r="2.75" fill="var(--accent)" />
        </svg>
      </span>
      {showWordmark && (
        <span className="font-display text-[17px] font-bold tracking-[-0.03em] text-[var(--fg)]">
          Study<span className="text-[var(--accent)]">AI</span>
        </span>
      )}
    </span>
  );
}
