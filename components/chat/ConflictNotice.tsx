'use client';

import React from 'react';
import { TriangleAlert } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ConflictMetadata } from '@/types/chat';

export interface ConflictNoticeProps {
  conflict: ConflictMetadata;
  className?: string;
}

function formatValue(value: number | string, unit?: string | null): string {
  return unit ? `${value} ${unit}` : `${value}`;
}

export function ConflictNotice({ conflict, className }: ConflictNoticeProps) {
  const heading =
    conflict.type === 'SCOPE_DIFFERENCE'
      ? 'Same subject, different scope'
      : 'Conflicting information found';

  return (
    <section
      data-testid="conflict-notice"
      aria-label="Conflicting sources notice"
      className={cn(
        'flex w-full flex-col gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm',
        className
      )}
    >
      <div className="flex items-center gap-2 font-semibold text-amber-700 dark:text-amber-400">
        <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
        <span>{heading}</span>
      </div>

      <dl className="flex flex-col gap-1 text-foreground">
        <div className="flex flex-col">
          <dt className="text-xs font-medium text-muted-foreground">
            Source A
            {conflict.left_document_id ? (
              <>
                {' '}
                <span title={conflict.left_document_id}>
                  ({conflict.left_document_id.slice(0, 8)}…)
                </span>
              </>
            ) : null}
          </dt>
          <dd>
            {formatValue(conflict.left_value, conflict.unit)} —{' '}
            {conflict.left_claim}
          </dd>
        </div>
        <div className="flex flex-col">
          <dt className="text-xs font-medium text-muted-foreground">
            Source B
            {conflict.right_document_id ? (
              <>
                {' '}
                <span title={conflict.right_document_id}>
                  ({conflict.right_document_id.slice(0, 8)}…)
                </span>
              </>
            ) : null}
          </dt>
          <dd>
            {formatValue(conflict.right_value, conflict.unit)} —{' '}
            {conflict.right_claim}
          </dd>
        </div>
      </dl>

      {conflict.type === 'POSSIBLE_SUPERSESSION' ? (
        <p className="text-xs text-muted-foreground">
          A newer source may supersede the older one. Verify which source is
          currently in force.
        </p>
      ) : null}

      <p className="text-xs text-muted-foreground">{conflict.reason}</p>
    </section>
  );
}
