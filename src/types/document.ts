export type DocumentProcessingStatus =
  | "uploading"
  | "extracting"
  | "embedding"
  | "ready"
  | "failed";

export interface TocEntry {
  title: string;
  pageNumber: number;
  level: number;
}

export interface StudyDocument {
  id: string;
  user_id: string;
  title: string;
  file_name: string;
  storage_path: string;
  file_size: number;
  mime_type: string;
  file_hash?: string | null;
  page_count: number;
  status: DocumentProcessingStatus;
  error_message?: string | null;
  toc_json?: TocEntry[];
  last_opened_at?: string | null;
  last_page_number: number;
  created_at: string;
  updated_at: string;
  signed_url?: string | null;
  completion_percent?: number;
  studied_pages?: number;
  active_study_seconds?: number;
}

export interface DocumentPage {
  id: string;
  document_id: string;
  user_id: string;
  page_number: number;
  heading?: string | null;
  text_content: string;
  word_count: number;
  created_at: string;
}

export interface DocumentChunk {
  id: string;
  document_id: string;
  page_number: number;
  chunk_index: number;
  content: string;
  similarity?: number;
}

export interface Bookmark {
  id: string;
  user_id: string;
  document_id: string;
  page_number: number;
  label: string;
  note?: string | null;
  created_at: string;
}

export interface Highlight {
  id: string;
  user_id: string;
  document_id: string;
  page_number: number;
  selected_text: string;
  color: string;
  note?: string | null;
  rects?: Array<{ x: number; y: number; width: number; height: number }>;
  created_at: string;
}
