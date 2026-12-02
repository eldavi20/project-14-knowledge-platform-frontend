import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuditLog } from '@/components/admin/AuditLog';
import { fetchAdminAuditLogs } from '@/lib/admin';
import type { AdminAuditLogListResponse } from '@/types/admin';

vi.mock('@/lib/admin', () => ({
  fetchAdminAuditLogs: vi.fn(),
}));

const pageOneResponse: AdminAuditLogListResponse = {
  logs: [
    {
      id: 2,
      request_id: '22222222-2222-2222-2222-222222222222',
      timestamp: '2026-11-29T15:30:00Z',
      user_id: 2,
      user_email: 'intern@company.com',
      query_hash: 'bbbbbbbbbbbb1111111111111111111111111111111111111111111111111111',
      query_classification: 'refused',
      authorization_decision: 'blocked',
      refusal_reason: 'PERMISSION_BLOCKED',
      sources_retrieved: 0,
      latency_ms: 85,
      conflict_detected: false,
      model_used: null,
    },
    {
      id: 1,
      request_id: '11111111-1111-1111-1111-111111111111',
      timestamp: '2026-11-29T14:00:00Z',
      user_id: 1,
      user_email: 'alice@company.com',
      query_hash: 'aaaaaaaaaaaa2222222222222222222222222222222222222222222222222222',
      query_classification: 'answered',
      authorization_decision: 'allowed',
      refusal_reason: null,
      sources_retrieved: 3,
      latency_ms: 310,
      conflict_detected: false,
      model_used: 'gpt-4o-mini',
    },
  ],
  total: 3,
  limit: 2,
  offset: 0,
};

const pageTwoResponse: AdminAuditLogListResponse = {
  logs: [
    {
      id: 0,
      request_id: '00000000-0000-0000-0000-000000000000',
      timestamp: '2026-11-29T12:00:00Z',
      user_id: null,
      user_email: null,
      query_hash: 'cccccccccccc3333333333333333333333333333333333333333333333333333',
      query_classification: 'answered',
      authorization_decision: 'allowed',
      refusal_reason: null,
      sources_retrieved: 1,
      latency_ms: null,
      conflict_detected: false,
      model_used: null,
    },
  ],
  total: 3,
  limit: 2,
  offset: 2,
};

describe('AuditLog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders AdminLoadingState while audit logs are loading', () => {
    (fetchAdminAuditLogs as ReturnType<typeof vi.fn>).mockImplementationOnce(
      () => new Promise(() => {})
    );

    render(<AuditLog />);

    expect(screen.getByTestId('admin-loading-state')).toBeInTheDocument();
    expect(screen.getByTestId('admin-loading-table')).toBeInTheDocument();
  });

  it('renders live audit log rows with user email, truncated query hash, decision badge, sources, and latency', async () => {
    (fetchAdminAuditLogs as ReturnType<typeof vi.fn>).mockResolvedValueOnce(
      pageOneResponse
    );

    render(<AuditLog pageSize={2} />);

    await waitFor(() => {
      expect(screen.getByTestId('audit-log')).toBeInTheDocument();
    });

    expect(screen.getByTestId('audit-total-count')).toHaveTextContent('3');
    expect(screen.getByTestId('audit-pagination-summary')).toHaveTextContent(
      'Showing 1–2 of 3'
    );

    const rows = screen.getAllByTestId('audit-log-row');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent('intern@company.com');
    expect(rows[0]).toHaveTextContent('bbbbbbbbbbbb…');
    expect(rows[0]).toHaveTextContent('PERMISSION_BLOCKED');
    expect(rows[0]).toHaveTextContent('0 chunks');
    expect(rows[0]).toHaveTextContent('85 ms');

    expect(rows[1]).toHaveTextContent('alice@company.com');
    expect(rows[1]).toHaveTextContent('aaaaaaaaaaaa…');
    expect(rows[1]).toHaveTextContent('3 chunks');
    expect(rows[1]).toHaveTextContent('310 ms');

    const hashes = screen.getAllByTestId('audit-query-hash');
    expect(hashes[0]).toHaveAttribute('title', pageOneResponse.logs[0].query_hash);
    expect(hashes[1]).toHaveAttribute('title', pageOneResponse.logs[1].query_hash);

    const badges = screen.getAllByTestId('audit-decision-badge');
    expect(badges[0]).toHaveTextContent('blocked');
    expect(badges[1]).toHaveTextContent('allowed');
  });

  it('paginates with Next and Previous buttons and disables at boundaries', async () => {
    (fetchAdminAuditLogs as ReturnType<typeof vi.fn>)
      .mockResolvedValueOnce(pageOneResponse)
      .mockResolvedValueOnce(pageTwoResponse)
      .mockResolvedValueOnce(pageOneResponse);

    render(<AuditLog pageSize={2} />);

    await waitFor(() => {
      expect(screen.getByTestId('audit-log')).toBeInTheDocument();
    });

    expect(screen.getByTestId('audit-prev-page')).toBeDisabled();
    expect(screen.getByTestId('audit-next-page')).not.toBeDisabled();

    fireEvent.click(screen.getByTestId('audit-next-page'));

    await waitFor(() => {
      expect(fetchAdminAuditLogs).toHaveBeenLastCalledWith({
        limit: 2,
        offset: 2,
      });
      expect(screen.getByTestId('audit-pagination-summary')).toHaveTextContent(
        'Showing 3–3 of 3'
      );
    });

    expect(screen.getByTestId('audit-prev-page')).not.toBeDisabled();
    expect(screen.getByTestId('audit-next-page')).toBeDisabled();
    expect(screen.getByTestId('audit-log-row')).toHaveTextContent('Unknown');
    expect(screen.getByTestId('audit-log-row')).toHaveTextContent('—');

    fireEvent.click(screen.getByTestId('audit-prev-page'));

    await waitFor(() => {
      expect(fetchAdminAuditLogs).toHaveBeenLastCalledWith({
        limit: 2,
        offset: 0,
      });
      expect(screen.getByTestId('audit-pagination-summary')).toHaveTextContent(
        'Showing 1–2 of 3'
      );
    });
  });

  it('renders AdminEmptyState when logs and total are both empty', async () => {
    (fetchAdminAuditLogs as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      logs: [],
      total: 0,
      limit: 20,
      offset: 0,
    });

    render(<AuditLog />);

    await waitFor(() => {
      expect(screen.getByTestId('admin-empty-state')).toBeInTheDocument();
    });

    expect(screen.getByText('No audit logs recorded')).toBeInTheDocument();
  });

  it('renders AdminErrorState when API rejects and recovers on Retry click', async () => {
    (fetchAdminAuditLogs as ReturnType<typeof vi.fn>)
      .mockRejectedValueOnce(new Error('Admin access required'))
      .mockResolvedValueOnce(pageOneResponse);

    render(<AuditLog pageSize={2} />);

    await waitFor(() => {
      expect(screen.getByTestId('admin-error-state')).toBeInTheDocument();
    });

    expect(screen.getByText('Failed to load audit logs')).toBeInTheDocument();
    expect(screen.getByText('Admin access required')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('admin-retry-button'));

    await waitFor(() => {
      expect(screen.getByTestId('audit-log')).toBeInTheDocument();
    });

    expect(fetchAdminAuditLogs).toHaveBeenCalledTimes(2);
    expect(screen.getAllByTestId('audit-log-row')).toHaveLength(2);
  });
});
