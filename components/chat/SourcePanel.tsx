'use client';

import React from 'react';
import { X } from 'lucide-react';
import { ChunkCard } from '@/components/chat/ChunkCard';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { ChunkCitation } from '@/types/chat';

export interface SourcePanelProps {
  citation: ChunkCitation;
  index: number;
  onClose: () => void;
  className?: string;
}

export function SourcePanel({
  citation,
  index,
  onClose,
  className,
}: SourcePanelProps) {
  return (
    <aside
      data-testid="source-panel"
      aria-labelledby="source-panel-title"
      className={cn(
        'flex min-h-0 w-full flex-col gap-4 overflow-y-auto rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xs',
        className
      )}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2
            id="source-panel-title"
            className="text-base font-semibold text-foreground"
          >
            Source details
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Retrieved evidence for citation [{index + 1}].
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Close source panel"
          onClick={onClose}
        >
          <X aria-hidden="true" />
        </Button>
      </header>

      <ChunkCard chunk={citation} index={index} defaultExpanded />
    </aside>
  );
}
