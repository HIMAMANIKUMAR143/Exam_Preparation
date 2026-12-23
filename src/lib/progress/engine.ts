import type {
  DocumentProgressSummary,
  PageLearningStatus,
  PageProgressRecord,
  ProgressBreakdown,
} from "@/types/progress";

/**
 * Explainable Learning Progress Model
 * - Active reading evidence: 40%
 * - AI learning interaction: 25% (capped so questions alone never imply mastery)
 * - Content interaction (bookmarks/highlights/scroll): 10%
 * - Quiz performance (demonstrated mastery): 25%
 *
 * Separates Engagement (reading + AI + interactions) from Mastery (quiz accuracy).
 */
export const PROGRESS_WEIGHTS = {
  activeReading: 0.4,
  aiInteraction: 0.25,
  contentInteraction: 0.1,
  quizMastery: 0.25,
} as const;

export const STATUS_META: Record<
  PageLearningStatus,
  { label: string; shortLabel: string; colorClass: string; dotColor: string; description: string }
> = {
  not_visited: {
    label: "Not visited",
    shortLabel: "New",
    colorClass: "bg-[var(--surface-muted)] text-[var(--fg-muted)]",
    dotColor: "#94a3b8",
    description: "You have not opened this page yet.",
  },
  visited: {
    label: "Visited",
    shortLabel: "Visited",
    colorClass: "bg-sky-500/12 text-sky-600 dark:text-sky-400",
    dotColor: "#0ea5e9",
    description: "Opened briefly without sustained reading time.",
  },
  reading: {
    label: "Reading",
    shortLabel: "Reading",
    colorClass: "bg-amber-500/12 text-amber-700 dark:text-amber-400",
    dotColor: "#f59e0b",
    description: "Actively reading and spending focused time on this page.",
  },
  partially_studied: {
    label: "Partially studied",
    shortLabel: "Partial",
    colorClass: "bg-indigo-500/12 text-indigo-700 dark:text-indigo-300",
    dotColor: "#6366f1",
    description: "Solid reading or AI engagement, needs deeper review or a quiz check.",
  },
  studied: {
    label: "Studied",
    shortLabel: "Studied",
    colorClass: "bg-[var(--accent-soft)] text-[var(--accent)]",
    dotColor: "#7c3aed",
    description: "Strong reading evidence combined with active comprehension signals.",
  },
  reviewed: {
    label: "Reviewed",
    shortLabel: "Mastered",
    colorClass: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400",
    dotColor: "#10b981",
    description: "Revisited and demonstrated mastery via quiz or explicit review.",
  },
};

export interface ProgressInput {
  active_reading_seconds: number;
  visit_count: number;
  questions_count: number;
  explanations_count: number;
  bookmarks_count: number;
  highlights_count: number;
  quiz_score: number | null;
  scroll_ratio?: number;
  manual_status_override?: PageLearningStatus | null;
}

export function calculatePageProgress(input: ProgressInput): ProgressBreakdown {
  const readingSeconds = Math.max(0, input.active_reading_seconds || 0);
  const visits = Math.max(0, input.visit_count || 0);
  const questions = Math.max(0, input.questions_count || 0);
  const explanations = Math.max(0, input.explanations_count || 0);
  const bookmarks = Math.max(0, input.bookmarks_count || 0);
  const highlights = Math.max(0, input.highlights_count || 0);
  const scrollRatio = Math.min(1, Math.max(0, input.scroll_ratio ?? 0));

  // Target ~180s (3 min) of focused active reading for full reading evidence
  const activeReadingScore = Math.min(100, (readingSeconds / 180) * 100);

  // AI interaction: questions + explanations, diminishing returns so asking alone never proves understanding
  const rawAi = questions * 35 + explanations * 30;
  const aiInteractionScore = Math.min(100, rawAi);

  // Content interaction: bookmarks, highlights, and deep scroll
  const contentInteractionScore = Math.min(
    100,
    bookmarks * 35 + highlights * 30 + scrollRatio * 45
  );

  // Mastery strictly comes from quiz accuracy (or null if unquizzed)
  const quizMasteryScore =
    input.quiz_score !== null && input.quiz_score !== undefined
      ? Math.min(100, Math.max(0, input.quiz_score))
      : 0;

  // Engagement score normalized to 0-100 across the 75% non-quiz weights
  const engagementScore = Math.round(
    (activeReadingScore * PROGRESS_WEIGHTS.activeReading +
      aiInteractionScore * PROGRESS_WEIGHTS.aiInteraction +
      contentInteractionScore * PROGRESS_WEIGHTS.contentInteraction) /
      0.75
  );

  const masteryScore = Math.round(quizMasteryScore);

  const overallScore = Math.round(
    activeReadingScore * PROGRESS_WEIGHTS.activeReading +
      aiInteractionScore * PROGRESS_WEIGHTS.aiInteraction +
      contentInteractionScore * PROGRESS_WEIGHTS.contentInteraction +
      quizMasteryScore * PROGRESS_WEIGHTS.quizMastery
  );

  // Determine explainable recommended status
  // Note: A question alone cannot mark a page "studied".
  let recommendedStatus: PageLearningStatus = "not_visited";
  if (visits === 0 && readingSeconds === 0 && questions === 0 && explanations === 0) {
    recommendedStatus = "not_visited";
  } else if (
    visits >= 2 &&
    masteryScore >= 80 &&
    activeReadingScore >= 60
  ) {
    recommendedStatus = "reviewed";
  } else if (
    (overallScore >= 68 && activeReadingScore >= 50) ||
    (activeReadingScore >= 75 && masteryScore >= 70)
  ) {
    recommendedStatus = "studied";
  } else if (
    overallScore >= 38 ||
    activeReadingScore >= 40 ||
    (readingSeconds >= 45 && (questions > 0 || explanations > 0))
  ) {
    recommendedStatus = "partially_studied";
  } else if (readingSeconds >= 15 || scrollRatio >= 0.35) {
    recommendedStatus = "reading";
  } else {
    recommendedStatus = "visited";
  }

  const reasons: string[] = [];
  if (readingSeconds === 0 && questions > 0) {
    reasons.push("Questions asked, but active reading time is still low.");
  } else if (activeReadingScore >= 80) {
    reasons.push("Strong focused reading time recorded.");
  } else if (readingSeconds > 0) {
    reasons.push(`${Math.round(readingSeconds)}s active reading logged.`);
  }
  if (input.quiz_score !== null) {
    reasons.push(`Quiz mastery at ${masteryScore}%.`);
  } else if (recommendedStatus !== "not_visited") {
    reasons.push("Take a quick quiz to verify concept mastery.");
  }

  return {
    activeReadingScore: Math.round(activeReadingScore),
    aiInteractionScore: Math.round(aiInteractionScore),
    contentInteractionScore: Math.round(contentInteractionScore),
    quizMasteryScore: masteryScore,
    engagementScore,
    masteryScore,
    overallScore,
    recommendedStatus: input.manual_status_override ?? recommendedStatus,
    explanation: reasons.join(" "),
  };
}

export function summarizeDocumentProgress(
  documentId: string,
  totalPages: number,
  records: PageProgressRecord[]
): DocumentProgressSummary {
  const safeTotal = Math.max(0, totalPages);
  const byPage = new Map<number, PageProgressRecord>();
  for (const rec of records) {
    byPage.set(rec.page_number, rec);
  }

  let studiedPages = 0;
  let reviewedPages = 0;
  let partiallyStudiedPages = 0;
  let readingPages = 0;
  let visitedPages = 0;
  let notVisitedPages = 0;
  let totalActiveSeconds = 0;
  let engagementSum = 0;
  let masterySum = 0;
  let quizzedCount = 0;
  const pagesNeedingRevision: number[] = [];

  for (let p = 1; p <= safeTotal; p++) {
    const rec = byPage.get(p);
    if (!rec) {
      notVisitedPages++;
      continue;
    }

    totalActiveSeconds += rec.active_reading_seconds || 0;
    engagementSum += rec.engagement_score || 0;
    if (rec.quiz_score !== null && rec.quiz_score !== undefined) {
      masterySum += rec.quiz_score;
      quizzedCount++;
      if (rec.quiz_score < 65) {
        pagesNeedingRevision.push(p);
      }
    } else if (rec.status === "partially_studied") {
      pagesNeedingRevision.push(p);
    }

    const effective = rec.manual_status_override ?? rec.status;
    switch (effective) {
      case "reviewed":
        reviewedPages++;
        break;
      case "studied":
        studiedPages++;
        break;
      case "partially_studied":
        partiallyStudiedPages++;
        break;
      case "reading":
        readingPages++;
        break;
      case "visited":
        visitedPages++;
        break;
      default:
        notVisitedPages++;
    }
  }

  const weightedCompleted =
    reviewedPages + studiedPages + partiallyStudiedPages * 0.5 + readingPages * 0.2;
  const completionPercent =
    safeTotal > 0 ? Math.min(100, Math.round((weightedCompleted / safeTotal) * 100)) : 0;

  return {
    documentId,
    totalPages: safeTotal,
    studiedPages,
    reviewedPages,
    partiallyStudiedPages,
    readingPages,
    visitedPages,
    notVisitedPages,
    completionPercent,
    avgMasteryScore: quizzedCount > 0 ? Math.round(masterySum / quizzedCount) : 0,
    avgEngagementScore: safeTotal > 0 ? Math.round(engagementSum / safeTotal) : 0,
    totalActiveSeconds,
    pagesNeedingRevision: pagesNeedingRevision.slice(0, 12),
  };
}
