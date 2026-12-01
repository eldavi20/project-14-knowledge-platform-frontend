export interface AdminDocumentItem {
  id: string;
  title: string;
  source: string;
  status: string;
  acl_groups: string[];
  created_at?: string | null;
  updated_at?: string | null;
}

export interface AdminDocumentListResponse {
  documents: AdminDocumentItem[];
  total: number;
}

export interface AdminAuditLogItem {
  id: string | number;
  request_id: string;
  timestamp: string;
  user_id: string | number | null;
  user_email: string | null;
  query_hash: string;
  query_classification: string | null;
  authorization_decision: string;
  refusal_reason: string | null;
  sources_retrieved: number;
  latency_ms: number | null;
  conflict_detected: boolean;
  model_used: string | null;
}

export interface AdminAuditLogListResponse {
  logs: AdminAuditLogItem[];
  total: number;
  limit: number;
  offset: number;
}
