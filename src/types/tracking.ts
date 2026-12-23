export type ActivityEventType =
  | "page_view"
  | "question_asked"
  | "explanation_generated"
  | "bookmark_added"
  | "highlight_added"
  | "quiz_completed"
  | "status_updated"
  | "document_uploaded"
  | "review_completed";

export interface ActivityEvent {
  id: string;
  user_id: string;
  document_id?: string | null;
  document_title?: string | null;
  page_number?: number | null;
  event_type: ActivityEventType;
  metadata?: Record<string, unknown>;
  created_at: string;
}

export interface StudySession {
  id: string;
  user_id: string;
  document_id?: string | null;
  started_at: string;
  ended_at?: string | null;
  last_heartbeat_at: string;
  active_seconds: number;
  pages_visited: number[];
  is_active: boolean;
}

export interface SessionRestoreState {
  lastDocumentId: string | null;
  lastDocumentTitle: string | null;
  lastPageNumber: number;
  lastConversationId: string | null;
  lastScrollPosition: number;
  lastActiveAt: string | null;
  completionPercent: number;
}

export interface WeeklyAnalyticsPoint {
  date: string;
  label: string;
  studyMinutes: number;
  pagesStudied: number;
  questionsAsked: number;
}
