import {
  FileSearch,
  MessageSquareQuote,
  Timer,
  Layers,
  GraduationCap,
  History,
} from "lucide-react";

const FEATURES = [
  {
    icon: FileSearch,
    title: "Interactive three-panel PDF reader",
    description:
      "Navigate thumbnails, search text, zoom cleanly, highlight passages, bookmark equations, and inspect page completion side-by-side.",
  },
  {
    icon: MessageSquareQuote,
    title: "Retrieval-augmented AI tutor",
    description:
      "Every response is grounded in your uploaded document chunks via pgvector semantic search, complete with clickable source page citations.",
  },
  {
    icon: Timer,
    title: "True active study-time tracking",
    description:
      "Powered by the Page Visibility API, focus/blur listeners, activity detection, and heartbeats—so idle tabs never inflate your study hours.",
  },
  {
    icon: GraduationCap,
    title: "Auto-generated concept quizzes",
    description:
      "Turn any studied section into a quick multiple-choice mastery check and immediately see which pages need revision.",
  },
  {
    icon: Layers,
    title: "Explainable progress statuses",
    description:
      "Move honestly across Not visited, Visited, Reading, Partially studied, Studied, and Reviewed—with manual overrides anytime.",
  },
  {
    icon: History,
    title: "Automatic session restoration",
    description:
      "Continuous saves on navigation, messages, visibility changes, and heartbeats ensure you return directly to your exact document and page.",
  },
];

export function FeatureSection() {
  return (
    <section
      id="features"
      className="relative mx-auto max-w-7xl px-5 sm:px-8 py-24 md:py-32 border-t border-[var(--border)]"
    >
      <div className="max-w-2xl mb-14">
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-[var(--accent)]">
          Platform capabilities
        </p>
        <h2 className="mt-4 font-display text-[clamp(2rem,4vw,3.25rem)] font-bold leading-[1.06] tracking-[-0.035em] text-[var(--fg)]">
          Everything focused learners need—nothing distracting.
        </h2>
      </div>

      <div className="grid gap-px overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--border)] md:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((feature) => {
          const Icon = feature.icon;
          return (
            <div
              key={feature.title}
              className="bg-[var(--surface)] p-7 sm:p-8 flex flex-col gap-4 hover:bg-[var(--bg-subtle)] transition-colors duration-200"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface-muted)] text-[var(--fg)]">
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.85} />
              </span>
              <div>
                <h3 className="font-display text-lg font-semibold tracking-[-0.02em] text-[var(--fg)]">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--fg-secondary)]">
                  {feature.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
