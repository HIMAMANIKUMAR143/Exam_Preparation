export type PageLearningStatus =
  | "not_visited"
  | "visited"
  | "reading"
  | "partially_studied"
  | "studied"
  | "reviewed";

export interface PageProgressRecord {
  id?: string;
  document_id: string;
  user_id?: string;
  page_number: number;
  status: PageLearningStatus;
  manual_status_override?: PageLearningStatus | null;
  active_reading_seconds: number;
  visit_count: number;
  questions_count: number;
  explanations_count: number;
  bookmarks_count: number;
  highlights_count: number;
  quiz_score: number | null;
  engagement_score: number;
  mastery_score: number;
  overall_score: number;
  scroll_ratio: number;
  first_visited_at?: string | null;
  last_visited_at?: string | null;
  updated_at?: string;
}

export interface ProgressBreakdown {
  activeReadingScore: number; // 0-100 (weight 40%)
  aiInteractionScore: number; // 0-100 (weight 25%)
  contentInteractionScore: number; // 0-100 (weight 10%)
  quizMasteryScore: number; // 0-100 (weight 25%)
  engagementScore: number; // weighted engagement evidence
  masteryScore: number; // quiz-demonstrated mastery
  overallScore: number; // 0-100 explainable composite score
  recommendedStatus: PageLearningStatus;
  explanation: string;
}

export interface DocumentProgressSummary {
  documentId: string;
  totalPages: number;
  studiedPages: number;
  reviewedPages: number;
  partiallyStudiedPages: number;
  readingPages: number;
  visitedPages: number;
  notVisitedPages: number;
  completionPercent: number;
  avgMasteryScore: number;
  avgEngagementScore: number;
  totalActiveSeconds: number;
  pagesNeedingRevision: number[];
}
