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
