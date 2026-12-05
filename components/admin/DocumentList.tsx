'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FileText, RefreshCw } from 'lucide-react';
import { AdminEmptyState } from '@/components/admin/AdminEmptyState';
import { AdminErrorState } from '@/components/admin/AdminErrorState';
import { AdminLoadingState } from '@/components/admin/AdminLoadingState';
import { Button } from '@/components/ui/button';
import { fetchAdminDocuments } from '@/lib/admin';
import { cn } from '@/lib/utils';
import type { AdminDocumentItem } from '@/types/admin';

function getStatusBadgeClasses(status: string): string {
  switch (status.toLowerCase()) {
    case 'indexed':
    case 'synced':
    case 'current':
    case 'active':
      return 'bg-green-50 text-green-700 border-green-200';
    case 'pending':
    case 'draft':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'failed':
    case 'error':
      return 'bg-red-50 text-red-700 border-red-200';
    default:
      return 'bg-gray-100 text-gray-700 border-gray-200';
  }
}

function formatSourceLabel(source: string): string {
  return source
    .split('_')
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : part))
    .join(' ');
}

export function DocumentList() {
  const [documents, setDocuments] = useState<AdminDocumentItem[]>([]);
  const [total, setTotal] = useState(0);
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

  const refreshDocuments = useCallback(async () => {
    const currentRequestId = ++requestIdRef.current;
    setIsRefreshing(true);
    setError(null);

    try {
      const response = await fetchAdminDocuments();
      if (!isMountedRef.current || currentRequestId !== requestIdRef.current) {
        return;
      }
      setDocuments(response.documents);
      setTotal(response.total);
    } catch (err) {
      if (!isMountedRef.current || currentRequestId !== requestIdRef.current) {
        return;
      }
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to load ingested documents.';
      setError(message);
    } finally {
      if (isMountedRef.current && currentRequestId === requestIdRef.current) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const currentRequestId = ++requestIdRef.current;

    void fetchAdminDocuments()
      .then((response) => {
        if (
          cancelled ||
          !isMountedRef.current ||
          currentRequestId !== requestIdRef.current
        ) {
          return;
        }
        setDocuments(response.documents);
        setTotal(response.total);
      })
      .catch((err) => {
        if (
          cancelled ||
          !isMountedRef.current ||
          currentRequestId !== requestIdRef.current
        ) {
          return;
        }
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to load ingested documents.';
        setError(message);
      })
      .finally(() => {
        if (
          !cancelled &&
          isMountedRef.current &&
          currentRequestId === requestIdRef.current
        ) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (isLoading) {
    return (
      <AdminLoadingState
        variant="table"
        columns={4}
        rows={4}
        label="Loading documents..."
      />
    );
  }

  if (error) {
    return (
      <AdminErrorState
        title="Failed to load documents"
        message={error}
        onRetry={() => void refreshDocuments()}
        isRetrying={isRefreshing}
      />
    );
  }

  if (documents.length === 0) {
    return (
      <AdminEmptyState
        title="No documents indexed"
        description="Ingested documents and their ACL group assignments will appear here once synced."
        icon={<FileText className="size-6" />}
        actionLabel="Refresh"
        onAction={() => void refreshDocuments()}
      />
    );
  }

  return (
    <div
      data-testid="document-list"
      className="bg-white shadow rounded-lg p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-medium text-gray-900">Documents</h2>
            <span
              data-testid="document-total-count"
              className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700"
            >
              {total}
            </span>
          </div>
          <p className="text-sm text-gray-500 mt-0.5">
            Manage and inspect ingested system documents and their ACL status.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isRefreshing}
          data-testid="document-refresh-button"
          onClick={() => void refreshDocuments()}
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
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Title
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Source
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                ACL Groups
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {documents.map((doc) => (
              <tr key={doc.id} data-testid="document-row">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {doc.title}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {formatSourceLabel(doc.source)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <span
                    data-testid="document-status-badge"
                    className={cn(
                      'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize',
                      getStatusBadgeClasses(doc.status)
                    )}
                  >
                    {doc.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-gray-500">
                  {doc.acl_groups.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {doc.acl_groups.map((group) => (
                        <span
                          key={`${doc.id}-${group}`}
                          className="inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 border border-blue-200"
                        >
                          {group}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-xs text-gray-400">None</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
