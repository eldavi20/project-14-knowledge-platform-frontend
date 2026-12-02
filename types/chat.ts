export interface ChunkCitation {
  chunk_id: string;
  document_id: string;
  document_title: string;
  content: string;
  score: number;
  metadata?: Record<string, unknown>;
}

export interface ChatMessageCreateRequest {
  session_id: string;
  content: string;
  top_k?: number;
}

export interface ConflictMetadata {
  type: string;
  subject: string;
  unit?: string | null;
  left_document_id?: string | null;
  right_document_id?: string | null;
  left_value: number | string;
  right_value: number | string;
  left_claim: string;
  right_claim: string;
  supersession_status?: string | null;
  reason: string;
}

export interface ChatMessageResponse {
  message_id: string;
  session_id: string;
  role: 'assistant' | 'user';
  content: string;
  citations: ChunkCitation[];
  conflicts?: ConflictMetadata[];
  created_at: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: ChunkCitation[];
  conflicts?: ConflictMetadata[];
  createdAt: string;
  error?: string;
}
