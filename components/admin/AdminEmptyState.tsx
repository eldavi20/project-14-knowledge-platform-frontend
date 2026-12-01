'use client';

import React from 'react';
import { Inbox } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface AdminEmptyStateProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function AdminEmptyState({
  title,
  description,
  icon,
  actionLabel,
  onAction,
  className,
}: AdminEmptyStateProps) {
  return (
    <div
      data-testid="admin-empty-state"
      className={cn(
        'flex flex-col items-center justify-center rounded-lg border border-dashed border-gray-300 bg-white px-6 py-12 text-center shadow-xs',
        className
      )}
    >
      <div
        className="mb-3 flex size-12 items-center justify-center rounded-full bg-gray-100 text-gray-500"
        aria-hidden="true"
      >
        {icon ?? <Inbox className="size-6" />}
      </div>
      <h3 className="text-base font-medium text-gray-900">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-gray-500">{description}</p>
      {actionLabel && onAction && (
        <div className="mt-5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid="admin-empty-action"
            onClick={onAction}
          >
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
