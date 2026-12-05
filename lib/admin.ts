import { apiClient } from '@/lib/api';
import type {
  AdminAuditLogListResponse,
  AdminDocumentListResponse,
  AdminMetricsResponse,
} from '@/types/admin';

export async function fetchAdminDocuments(): Promise<AdminDocumentListResponse> {
  return apiClient<AdminDocumentListResponse>('/api/admin/documents');
}

export async function fetchAdminAuditLogs(params?: {
  limit?: number;
  offset?: number;
}): Promise<AdminAuditLogListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.limit !== undefined) {
    searchParams.set('limit', String(params.limit));
  }
  if (params?.offset !== undefined) {
    searchParams.set('offset', String(params.offset));
  }

  const query = searchParams.toString();
  const endpoint = query
    ? `/api/admin/audit-logs?${query}`
    : '/api/admin/audit-logs';

  return apiClient<AdminAuditLogListResponse>(endpoint);
}

export async function fetchAdminMetrics(): Promise<AdminMetricsResponse> {
  return apiClient<AdminMetricsResponse>('/api/admin/metrics');
}
