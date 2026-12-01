'use client';

import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface AdminLoadingStateProps {
  variant?: 'table' | 'cards' | 'panel';
  rows?: number;
  columns?: number;
  label?: string;
  className?: string;
}

export function AdminLoadingState({
  variant = 'table',
  rows = 4,
  columns = 4,
  label = 'Loading...',
  className,
}: AdminLoadingStateProps) {
  const rowItems = Array.from({ length: Math.max(1, rows) }, (_, i) => i);
  const colItems = Array.from({ length: Math.max(1, columns) }, (_, i) => i);

  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      data-testid="admin-loading-state"
      data-variant={variant}
      className={cn('bg-white shadow rounded-lg p-6 space-y-4', className)}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-2 flex-1">
          <div className="h-5 w-48 rounded bg-gray-200 animate-pulse" />
          <div className="h-3.5 w-72 max-w-full rounded bg-gray-100 animate-pulse" />
        </div>
        <div className="inline-flex items-center gap-2 text-xs font-medium text-gray-500">
          <Loader2 className="size-4 animate-spin text-blue-600" aria-hidden="true" />
          <span>{label}</span>
        </div>
      </div>

      {variant === 'table' && (
        <div
          data-testid="admin-loading-table"
          className="border border-gray-200 rounded-md overflow-hidden"
        >
          <div
            className="grid gap-4 bg-gray-50 px-6 py-3 border-b border-gray-200"
            style={{ gridTemplateColumns: `repeat(${colItems.length}, minmax(0, 1fr))` }}
          >
            {colItems.map((col) => (
              <div
                key={`header-${col}`}
                className="h-3 w-20 rounded bg-gray-200 animate-pulse"
              />
            ))}
          </div>
          <div className="divide-y divide-gray-200 bg-white">
            {rowItems.map((row) => (
              <div
                key={`row-${row}`}
                className="grid gap-4 px-6 py-4"
                style={{ gridTemplateColumns: `repeat(${colItems.length}, minmax(0, 1fr))` }}
              >
                {colItems.map((col) => (
                  <div
                    key={`cell-${row}-${col}`}
                    className="h-4 rounded bg-gray-100 animate-pulse"
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {variant === 'cards' && (
        <div
          data-testid="admin-loading-cards"
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          {[0, 1, 2].map((card) => (
            <div
              key={`card-${card}`}
              className="bg-gray-50 p-4 rounded-lg border border-gray-200 space-y-3"
            >
              <div className="h-3.5 w-32 rounded bg-gray-200 animate-pulse" />
              <div className="h-8 w-24 rounded bg-gray-200 animate-pulse" />
              <div className="h-3 w-40 rounded bg-gray-100 animate-pulse" />
            </div>
          ))}
        </div>
      )}

      {variant === 'panel' && (
        <div data-testid="admin-loading-panel" className="space-y-3 pt-2">
          {rowItems.map((row) => (
            <div
              key={`panel-${row}`}
              className="h-4 w-full rounded bg-gray-100 animate-pulse"
            />
          ))}
        </div>
      )}

      <span className="sr-only">{label}</span>
    </div>
  );
}
