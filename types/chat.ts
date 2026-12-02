export interface ChunkCitation {
  chunk_id: string;
  document_id: string;
  document_title: string;
  content: string;
  score: number;
  metadata?: Record<string, unknown>;
}

export type ChatWarningType =
  | 'stale_source'
  | 'aging_source'
  | 'index_stale'
  | 'source_changed_after_sync'
  | 'invalid_metadata';

export interface ChatWarning {
  type: ChatWarningType;
  message: string;
  document_id?: string | null;
  tier?: string | null;
  age_days?: number | null;
  sync_age_days?: number | null;
}

export interface ChatMessageCreateRequest {
  session_id: string;
  content: string;
  top_k?: number;
}

export interface ChatMessageResponse {
  message_id: string;
  session_id: string;
  role: 'assistant' | 'user';
  content: string;
  citations: ChunkCitation[];
  warnings?: ChatWarning[];
  created_at: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: ChunkCitation[];
  warnings?: ChatWarning[];
  createdAt: string;
  error?: string;
}
