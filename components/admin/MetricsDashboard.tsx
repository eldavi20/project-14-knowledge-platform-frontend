'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  Clock,
  FileText,
  Info,
  RefreshCw,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { AdminErrorState } from '@/components/admin/AdminErrorState';
import { AdminLoadingState } from '@/components/admin/AdminLoadingState';
import { LeakGauge } from '@/components/admin/LeakGauge';
import { Button } from '@/components/ui/button';
import { fetchAdminMetrics } from '@/lib/admin';
import { cn } from '@/lib/utils';
import type { AdminMetricsResponse } from '@/types/admin';

function formatComputedAt(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return date.toLocaleString([], {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function MetricsDashboard() {
  const [metrics, setMetrics] = useState<AdminMetricsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const requestIdRef = useRef(0);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const loadMetrics = useCallback(async (isInitial = false) => {
    const currentRequestId = ++requestIdRef.current;
    if (isInitial) {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }
    setError(null);

    try {
      const response = await fetchAdminMetrics();
      if (!isMountedRef.current || currentRequestId !== requestIdRef.current) {
        return;
      }
      setMetrics(response);
    } catch (err) {
      if (!isMountedRef.current || currentRequestId !== requestIdRef.current) {
        return;
      }
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to load evaluation metrics.';
      setError(message);
    } finally {
      if (isMountedRef.current && currentRequestId === requestIdRef.current) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadMetrics(true);
  }, [loadMetrics]);

  if (isLoading) {
    return (
      <AdminLoadingState
        variant="cards"
        label="Loading evaluation metrics..."
      />
    );
  }

  if (error || !metrics) {
    return (
      <AdminErrorState
        title="Failed to load metrics"
        message={error ?? 'No metrics data was returned by the server.'}
        onRetry={() => void loadMetrics(false)}
        isRetrying={isRefreshing}
      />
    );
  }

  const precisionDisplay =
    metrics.retrieval_precision !== null && metrics.total_queries > 0
      ? `${metrics.retrieval_precision.toFixed(1)}%`
      : 'N/A';

  const avgLatencyDisplay = `${Math.round(metrics.avg_latency_ms)} ms`;

  return (
    <div data-testid="metrics-dashboard" className="space-y-6">
      <div className="bg-white shadow rounded-lg p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-medium text-gray-900">
              Evaluation &amp; System Metrics
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Last computed:{' '}
              <time
                data-testid="metrics-computed-at"
                dateTime={metrics.computed_at}
              >
                {formatComputedAt(metrics.computed_at)}
              </time>
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isRefreshing}
            data-testid="metrics-refresh-button"
            onClick={() => void loadMetrics(false)}
          >
            <RefreshCw
              className={cn('size-3.5', isRefreshing && 'animate-spin')}
              aria-hidden="true"
            />
            {isRefreshing ? 'Refreshing…' : 'Refresh'}
          </Button>
        </div>

        {/* Zero-query informational notice */}
        {metrics.total_queries === 0 && (
          <div
            data-testid="metrics-zero-queries-notice"
            className="flex items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50/70 px-4 py-3 text-sm text-blue-800"
          >
            <Info
              className="mt-0.5 size-4 shrink-0 text-blue-600"
              aria-hidden="true"
            />
            <span>
              No queries have been audited yet. Run queries in Chat to populate
              live retrieval precision and latency telemetry.
            </span>
          </div>
        )}

        {/* Primary Metrics Grid: LeakGauge + Precision + Latency */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <LeakGauge rate={metrics.permission_leakage_rate} />

          <div
            data-testid="metric-retrieval-precision"
            className="flex flex-col justify-between rounded-lg border border-gray-200 bg-gray-50 p-5"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-600">
                Retrieval Precision
              </p>
              <Target className="size-4 text-blue-600" aria-hidden="true" />
            </div>
            <p className="mt-3 text-3xl font-bold text-blue-600">
              {precisionDisplay}
            </p>
            <p className="mt-2 text-xs text-gray-500">
              Allowed queries returning authorized context chunks
            </p>
          </div>

          <div
            data-testid="metric-avg-latency"
            className="flex flex-col justify-between rounded-lg border border-gray-200 bg-gray-50 p-5"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-600">Avg Latency</p>
              <Clock className="size-4 text-gray-600" aria-hidden="true" />
            </div>
            <p className="mt-3 text-3xl font-bold text-gray-900">
              {avgLatencyDisplay}
            </p>
            <p className="mt-2 text-xs text-gray-500">
              Mean end-to-end query response latency
            </p>
          </div>
        </div>

        {/* Query & Corpus Telemetry Breakdown */}
        <div className="border-t border-gray-200 pt-5">
          <h3 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-1.5">
            <Activity className="size-4 text-gray-500" aria-hidden="true" />
            Query Telemetry Breakdown
          </h3>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            <div
              data-testid="metric-total-queries"
              className="rounded-lg border border-gray-200 bg-white p-3.5"
            >
              <p className="text-xs font-medium text-gray-500">Total Queries</p>
              <p className="mt-1 text-xl font-semibold text-gray-900">
                {metrics.total_queries}
              </p>
            </div>
            <div
              data-testid="metric-allowed-queries"
              className="rounded-lg border border-gray-200 bg-white p-3.5"
            >
              <p className="text-xs font-medium text-gray-500 flex items-center gap-1">
                <ShieldCheck
                  className="size-3.5 text-emerald-600"
                  aria-hidden="true"
                />
                Allowed
              </p>
              <p className="mt-1 text-xl font-semibold text-emerald-700">
                {metrics.allowed_queries}
              </p>
            </div>
            <div
              data-testid="metric-refused-queries"
              className="rounded-lg border border-gray-200 bg-white p-3.5"
            >
              <p className="text-xs font-medium text-gray-500">
                Refused / Blocked
              </p>
              <p className="mt-1 text-xl font-semibold text-amber-700">
                {metrics.refused_queries}
              </p>
            </div>
            <div
              data-testid="metric-conflict-count"
              className="rounded-lg border border-gray-200 bg-white p-3.5"
            >
              <p className="text-xs font-medium text-gray-500">Conflicts</p>
              <p className="mt-1 text-xl font-semibold text-gray-900">
                {metrics.conflict_count}
              </p>
            </div>
            <div
              data-testid="metric-total-documents"
              className="rounded-lg border border-gray-200 bg-white p-3.5"
            >
              <p className="text-xs font-medium text-gray-500 flex items-center gap-1">
                <FileText
                  className="size-3.5 text-gray-500"
                  aria-hidden="true"
                />
                Documents
              </p>
              <p className="mt-1 text-xl font-semibold text-gray-900">
                {metrics.total_documents}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
