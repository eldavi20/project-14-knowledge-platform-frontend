'use client';

import React from 'react';
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface AdminErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  isRetrying?: boolean;
  className?: string;
}

export function AdminErrorState({
  title = 'Failed to load data',
  message,
  onRetry,
  retryLabel = 'Retry',
  isRetrying = false,
  className,
}: AdminErrorStateProps) {
  return (
    <div
      role="alert"
      data-testid="admin-error-state"
      className={cn(
        'flex flex-col items-start gap-4 rounded-lg border border-red-200 bg-red-50/70 p-6 text-red-900 shadow-xs sm:flex-row sm:items-center sm:justify-between',
        className
      )}
    >
      <div className="flex items-start gap-3">
        <AlertCircle
          className="mt-0.5 size-5 shrink-0 text-red-600"
          aria-hidden="true"
        />
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-red-900">{title}</h3>
          <p className="text-sm text-red-700">{message}</p>
        </div>
      </div>

      {onRetry && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isRetrying}
          data-testid="admin-retry-button"
          onClick={onRetry}
          className="shrink-0 border-red-300 bg-white text-red-700 hover:bg-red-50 hover:text-red-800"
        >
          {isRetrying ? (
            <>
              <Loader2 className="animate-spin" aria-hidden="true" />
              Retrying…
            </>
          ) : (
            <>
              <RefreshCw aria-hidden="true" />
              {retryLabel}
            </>
          )}
        </Button>
      )}
    </div>
  );
}
