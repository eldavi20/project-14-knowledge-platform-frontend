import { apiClient } from '@/lib/api';
import type { AdminDocumentListResponse } from '@/types/admin';

export async function fetchAdminDocuments(): Promise<AdminDocumentListResponse> {
  return apiClient<AdminDocumentListResponse>('/api/admin/documents');
}
