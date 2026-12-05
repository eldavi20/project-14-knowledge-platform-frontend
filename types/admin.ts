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

export interface AdminMetricsResponse {
  permission_leakage_rate: number;
  retrieval_precision: number | null;
  avg_latency_ms: number;
  total_queries: number;
  allowed_queries: number;
  refused_queries: number;
  conflict_count: number;
  total_documents: number;
  computed_at: string;
}
