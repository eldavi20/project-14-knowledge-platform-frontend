import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DocumentList } from '@/components/admin/DocumentList';
import { fetchAdminDocuments } from '@/lib/admin';
import type { AdminDocumentListResponse } from '@/types/admin';

vi.mock('@/lib/admin', () => ({
  fetchAdminDocuments: vi.fn(),
}));

const sampleResponse: AdminDocumentListResponse = {
  documents: [
    {
      id: '11111111-1111-1111-1111-111111111111',
      title: 'Engineering Handbook',
      source: 'google_drive',
      status: 'indexed',
      acl_groups: ['engineering', 'managers'],
      created_at: '2026-11-25T10:00:00Z',
      updated_at: '2026-11-25T12:00:00Z',
    },
    {
      id: '22222222-2222-2222-2222-222222222222',
      title: 'Vacation Policy',
      source: 'mock',
      status: 'pending',
      acl_groups: [],
      created_at: '2026-11-25T11:00:00Z',
      updated_at: '2026-11-25T11:30:00Z',
    },
  ],
  total: 2,
};

describe('DocumentList', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders AdminLoadingState while the documents request is pending', () => {
    (fetchAdminDocuments as ReturnType<typeof vi.fn>).mockImplementationOnce(
      () => new Promise(() => {})
    );

    render(<DocumentList />);

    expect(screen.getByTestId('admin-loading-state')).toBeInTheDocument();
    expect(screen.getByTestId('admin-loading-table')).toBeInTheDocument();
  });

  it('renders live document rows with title, source, status badge, ACL groups, and total count', async () => {
    (fetchAdminDocuments as ReturnType<typeof vi.fn>).mockResolvedValueOnce(
      sampleResponse
    );

    render(<DocumentList />);

    await waitFor(() => {
      expect(screen.getByTestId('document-list')).toBeInTheDocument();
    });

    expect(screen.getByTestId('document-total-count')).toHaveTextContent('2');

    const rows = screen.getAllByTestId('document-row');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent('Engineering Handbook');
    expect(rows[0]).toHaveTextContent('Google Drive');
    expect(rows[0]).toHaveTextContent('engineering');
    expect(rows[0]).toHaveTextContent('managers');

    expect(rows[1]).toHaveTextContent('Vacation Policy');
    expect(rows[1]).toHaveTextContent('Mock');
    expect(rows[1]).toHaveTextContent('None');

    const badges = screen.getAllByTestId('document-status-badge');
    expect(badges[0]).toHaveTextContent('indexed');
    expect(badges[1]).toHaveTextContent('pending');
  });

  it('renders AdminEmptyState when documents list is empty', async () => {
    (fetchAdminDocuments as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      documents: [],
      total: 0,
    });

    render(<DocumentList />);

    await waitFor(() => {
      expect(screen.getByTestId('admin-empty-state')).toBeInTheDocument();
    });

    expect(screen.getByText('No documents indexed')).toBeInTheDocument();
  });

  it('renders AdminErrorState on failure and recovers when Retry is clicked', async () => {
    (fetchAdminDocuments as ReturnType<typeof vi.fn>)
      .mockRejectedValueOnce(new Error('Admin access required'))
      .mockResolvedValueOnce(sampleResponse);

    render(<DocumentList />);

    await waitFor(() => {
      expect(screen.getByTestId('admin-error-state')).toBeInTheDocument();
    });

    expect(screen.getByText('Failed to load documents')).toBeInTheDocument();
    expect(screen.getByText('Admin access required')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('admin-retry-button'));

    await waitFor(() => {
      expect(screen.getByTestId('document-list')).toBeInTheDocument();
    });

    expect(fetchAdminDocuments).toHaveBeenCalledTimes(2);
    expect(screen.getAllByTestId('document-row')).toHaveLength(2);
  });
});
