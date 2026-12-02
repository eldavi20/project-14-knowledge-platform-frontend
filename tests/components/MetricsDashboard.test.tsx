import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LeakGauge } from '@/components/admin/LeakGauge';
import { MetricsDashboard } from '@/components/admin/MetricsDashboard';
import { fetchAdminMetrics } from '@/lib/admin';
import type { AdminMetricsResponse } from '@/types/admin';

vi.mock('@/lib/admin', () => ({
  fetchAdminMetrics: vi.fn(),
}));

const populatedMetrics: AdminMetricsResponse = {
  permission_leakage_rate: 0,
  retrieval_precision: 95.0,
  avg_latency_ms: 312.46,
  total_queries: 25,
  allowed_queries: 20,
  refused_queries: 5,
  conflict_count: 2,
  total_documents: 12,
  computed_at: '2026-12-03T16:00:00Z',
};

const emptyMetrics: AdminMetricsResponse = {
  permission_leakage_rate: 0,
  retrieval_precision: null,
  avg_latency_ms: 0,
  total_queries: 0,
  allowed_queries: 0,
  refused_queries: 0,
  conflict_count: 0,
  total_documents: 5,
  computed_at: '2026-12-03T16:05:00Z',
};

describe('LeakGauge', () => {
  it('renders 0% with passing status and accessible meter semantics', () => {
    render(<LeakGauge rate={0} />);

    const gauge = screen.getByTestId('leak-gauge');
    expect(gauge).toHaveAttribute('role', 'meter');
    expect(gauge).toHaveAttribute('aria-valuemin', '0');
    expect(gauge).toHaveAttribute('aria-valuemax', '100');
    expect(gauge).toHaveAttribute('aria-valuenow', '0');
    expect(gauge).toHaveAttribute('data-severity', 'passing');

    expect(screen.getByTestId('leak-gauge-value')).toHaveTextContent('0%');
    expect(screen.getByTestId('leak-gauge-status')).toHaveTextContent(
      'Zero Leakage — Passing'
    );
  });

  it('renders warning and critical statuses for non-zero leakage and clamps out-of-range values', () => {
    const { rerender } = render(<LeakGauge rate={2.5} />);

    expect(screen.getByTestId('leak-gauge')).toHaveAttribute(
      'data-severity',
      'warning'
    );
    expect(screen.getByTestId('leak-gauge-value')).toHaveTextContent('2.5%');
    expect(screen.getByTestId('leak-gauge-status')).toHaveTextContent(
      'Warning — Leakage Detected'
    );

    rerender(<LeakGauge rate={12.4} />);
    expect(screen.getByTestId('leak-gauge')).toHaveAttribute(
      'data-severity',
      'critical'
    );
    expect(screen.getByTestId('leak-gauge-value')).toHaveTextContent('12.4%');
    expect(screen.getByTestId('leak-gauge-status')).toHaveTextContent(
      'Critical — Leakage Exceeds Threshold'
    );

    rerender(<LeakGauge rate={-15} />);
    expect(screen.getByTestId('leak-gauge')).toHaveAttribute('aria-valuenow', '0');
    expect(screen.getByTestId('leak-gauge-value')).toHaveTextContent('0%');

    rerender(<LeakGauge rate={150} />);
    expect(screen.getByTestId('leak-gauge')).toHaveAttribute('aria-valuenow', '100');
    expect(screen.getByTestId('leak-gauge-value')).toHaveTextContent('100%');
  });
});

describe('MetricsDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders AdminLoadingState while metrics are loading', () => {
    (fetchAdminMetrics as ReturnType<typeof vi.fn>).mockImplementationOnce(
      () => new Promise(() => {})
    );

    render(<MetricsDashboard />);

    expect(screen.getByTestId('admin-loading-state')).toBeInTheDocument();
    expect(screen.getByTestId('admin-loading-cards')).toBeInTheDocument();
  });

  it('renders live telemetry, LeakGauge, precision, avg latency, and query breakdown', async () => {
    (fetchAdminMetrics as ReturnType<typeof vi.fn>).mockResolvedValueOnce(
      populatedMetrics
    );

    render(<MetricsDashboard />);

    await waitFor(() => {
      expect(screen.getByTestId('metrics-dashboard')).toBeInTheDocument();
    });

    expect(screen.queryByTestId('metrics-zero-queries-notice')).not.toBeInTheDocument();
    expect(screen.getByTestId('leak-gauge-value')).toHaveTextContent('0%');
    expect(screen.getByTestId('metric-retrieval-precision')).toHaveTextContent('95.0%');
    expect(screen.getByTestId('metric-avg-latency')).toHaveTextContent('312 ms');
    expect(screen.getByTestId('metric-total-queries')).toHaveTextContent('25');
    expect(screen.getByTestId('metric-allowed-queries')).toHaveTextContent('20');
    expect(screen.getByTestId('metric-refused-queries')).toHaveTextContent('5');
    expect(screen.getByTestId('metric-conflict-count')).toHaveTextContent('2');
    expect(screen.getByTestId('metric-total-documents')).toHaveTextContent('12');
  });

  it('handles zero queries and null precision gracefully without NaN or crashes', async () => {
    (fetchAdminMetrics as ReturnType<typeof vi.fn>).mockResolvedValueOnce(
      emptyMetrics
    );

    render(<MetricsDashboard />);

    await waitFor(() => {
      expect(screen.getByTestId('metrics-dashboard')).toBeInTheDocument();
    });

    expect(screen.getByTestId('metrics-zero-queries-notice')).toBeInTheDocument();
    expect(screen.getByTestId('leak-gauge-value')).toHaveTextContent('0%');
    expect(screen.getByTestId('metric-retrieval-precision')).toHaveTextContent('N/A');
    expect(screen.getByTestId('metric-avg-latency')).toHaveTextContent('0 ms');
    expect(screen.getByTestId('metric-total-documents')).toHaveTextContent('5');
  });

  it('renders AdminErrorState on failure and recovers when Retry is clicked', async () => {
    (fetchAdminMetrics as ReturnType<typeof vi.fn>)
      .mockRejectedValueOnce(new Error('Admin access required'))
      .mockResolvedValueOnce(populatedMetrics);

    render(<MetricsDashboard />);

    await waitFor(() => {
      expect(screen.getByTestId('admin-error-state')).toBeInTheDocument();
    });

    expect(screen.getByText('Failed to load metrics')).toBeInTheDocument();
    expect(screen.getByText('Admin access required')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('admin-retry-button'));

    await waitFor(() => {
      expect(screen.getByTestId('metrics-dashboard')).toBeInTheDocument();
    });

    expect(fetchAdminMetrics).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId('metric-total-queries')).toHaveTextContent('25');
  });
});
