'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, History, RefreshCw } from 'lucide-react';
import { AdminEmptyState } from '@/components/admin/AdminEmptyState';
import { AdminErrorState } from '@/components/admin/AdminErrorState';
import { AdminLoadingState } from '@/components/admin/AdminLoadingState';
import { Button } from '@/components/ui/button';
import { fetchAdminAuditLogs } from '@/lib/admin';
import { cn } from '@/lib/utils';
import type { AdminAuditLogItem } from '@/types/admin';

const DEFAULT_PAGE_LIMIT = 20;

function formatTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return date.toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function truncateHash(hash: string): string {
  return hash.length > 12 ? `${hash.slice(0, 12)}…` : hash;
}

function getDecisionBadgeClasses(decision: string): string {
  switch (decision.toLowerCase()) {
    case 'allowed':
      return 'bg-green-50 text-green-700 border-green-200';
    case 'blocked':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'failed_closed':
      return 'bg-red-50 text-red-700 border-red-200';
    default:
      return 'bg-gray-100 text-gray-700 border-gray-200';
  }
}

export interface AuditLogProps {
  pageSize?: number;
}

export function AuditLog({ pageSize = DEFAULT_PAGE_LIMIT }: AuditLogProps = {}) {
  const [logs, setLogs] = useState<AdminAuditLogItem[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const hasLoadedOnceRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const loadLogs = useCallback(
    async (targetOffset: number, isInitial = false) => {
      const currentRequestId = ++requestIdRef.current;
      if (isInitial) {
        setIsLoading(true);
      } else {
        setIsRefreshing(true);
      }
      setError(null);

      try {
        const response = await fetchAdminAuditLogs({
          limit: pageSize,
          offset: targetOffset,
        });
        if (!isMountedRef.current || currentRequestId !== requestIdRef.current) {
          return;
        }
        hasLoadedOnceRef.current = true;
        setLogs(response.logs);
        setTotal(response.total);
      } catch (err) {
        if (!isMountedRef.current || currentRequestId !== requestIdRef.current) {
          return;
        }
        const message =
          err instanceof Error ? err.message : 'Unable to load audit logs.';
        setError(message);
      } finally {
        if (isMountedRef.current && currentRequestId === requestIdRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [pageSize]
  );

  useEffect(() => {
    void loadLogs(offset, !hasLoadedOnceRef.current);
  }, [offset, loadLogs]);

  if (isLoading) {
    return (
      <AdminLoadingState
        variant="table"
        columns={6}
        rows={5}
        label="Loading audit logs..."
      />
    );
  }

  if (error) {
    return (
      <AdminErrorState
        title="Failed to load audit logs"
        message={error}
        onRetry={() => void loadLogs(offset, false)}
        isRetrying={isRefreshing}
      />
    );
  }

  if (logs.length === 0 && total === 0) {
    return (
      <AdminEmptyState
        title="No audit logs recorded"
        description="Chronological query history, authorization decisions, and latency telemetry will appear here once queries are executed."
        icon={<History className="size-6" />}
        actionLabel="Refresh"
        onAction={() => void loadLogs(offset, false)}
      />
    );
  }

  const rangeStart = total === 0 ? 0 : offset + 1;
  const rangeEnd = Math.min(offset + logs.length, total);
  const canGoPrev = offset > 0 && !isRefreshing;
  const canGoNext = offset + pageSize < total && !isRefreshing;

  return (
    <div
      data-testid="audit-log"
      className="bg-white shadow rounded-lg p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-medium text-gray-900">Audit Logs</h2>
            <span
              data-testid="audit-total-count"
              className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700"
            >
              {total}
            </span>
          </div>
          <p className="text-sm text-gray-500 mt-0.5">
            Inspect chronological query history, authorization decisions, latency,
            and retrieved source counts.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isRefreshing}
          data-testid="audit-refresh-button"
          onClick={() => void loadLogs(offset, false)}
        >
          <RefreshCw
            className={cn('size-3.5', isRefreshing && 'animate-spin')}
            aria-hidden="true"
          />
          {isRefreshing ? 'Refreshing…' : 'Refresh'}
        </Button>
      </div>

      <div className="border border-gray-200 rounded-md overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Timestamp
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                User
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Query Hash
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Decision
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Sources
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Latency
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {logs.map((entry) => {
              const userDisplay =
                entry.user_email ??
                (entry.user_id !== null ? String(entry.user_id) : 'Unknown');
              return (
                <tr key={String(entry.id)} data-testid="audit-log-row">
                  <td className="px-4 py-3.5 whitespace-nowrap text-sm text-gray-500">
                    <time dateTime={entry.timestamp}>
                      {formatTimestamp(entry.timestamp)}
                    </time>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap text-sm text-gray-900">
                    {userDisplay}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap text-sm">
                    <div className="flex items-center gap-2">
                      <code
                        data-testid="audit-query-hash"
                        title={entry.query_hash}
                        className="cursor-help rounded bg-gray-100 px-1.5 py-0.5 font-mono text-xs text-gray-700"
                      >
                        {truncateHash(entry.query_hash)}
                      </code>
                      {entry.query_classification && (
                        <span className="inline-flex items-center rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-600 capitalize">
                          {entry.query_classification}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap text-sm">
                    <div className="flex flex-col items-start gap-0.5">
                      <span
                        data-testid="audit-decision-badge"
                        className={cn(
                          'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
                          getDecisionBadgeClasses(entry.authorization_decision)
                        )}
                      >
                        {entry.authorization_decision}
                      </span>
                      {entry.refusal_reason && (
                        <span className="text-xs text-gray-500">
                          {entry.refusal_reason}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap text-sm text-gray-700">
                    {entry.sources_retrieved}{' '}
                    {entry.sources_retrieved === 1 ? 'chunk' : 'chunks'}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap text-sm text-gray-500">
                    {entry.latency_ms !== null ? `${entry.latency_ms} ms` : '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-sm text-gray-500">
        <span data-testid="audit-pagination-summary">
          Showing {rangeStart}–{rangeEnd} of {total}
        </span>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!canGoPrev}
            data-testid="audit-prev-page"
            onClick={() => setOffset((prev) => Math.max(0, prev - pageSize))}
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            Previous
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!canGoNext}
            data-testid="audit-next-page"
            onClick={() => setOffset((prev) => prev + pageSize)}
          >
            Next
            <ChevronRight className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
