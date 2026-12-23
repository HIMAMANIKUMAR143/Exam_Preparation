export type MessageRole = "user" | "assistant" | "system";

export type AiActionType =
  | "question"
  | "explain_page"
  | "explain_selection"
  | "explain_topic"
  | "simplify"
  | "examples"
  | "summary"
  | "quiz"
  | "revision_notes";

export interface PageCitation {
  pageNumber: number;
  excerpt: string;
  similarity?: number;
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  document_id: string;
  role: MessageRole;
  content: string;
  citations: PageCitation[];
  action_type?: AiActionType | null;
  target_page?: number | null;
  created_at: string;
}

export interface Conversation {
  id: string;
  user_id: string;
  document_id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  pageNumber: number;
}

export interface Quiz {
  id: string;
  user_id: string;
  document_id: string;
  title: string;
  page_numbers: number[];
  questions: QuizQuestion[];
  created_at: string;
}

export interface QuizAttempt {
  id: string;
  quiz_id: string;
  user_id: string;
  document_id: string;
  answers: Record<string, number>;
  score_percent: number;
  correct_count: number;
  total_count: number;
  page_scores: Record<number, number>;
  completed_at: string;
}
