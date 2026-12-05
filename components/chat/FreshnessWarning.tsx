"use client";

import { FreshnessBadge } from "./FreshnessBadge";

export type FreshnessWarningType =
  | "stale_source"
  | "aging_source"
  | "index_stale"
  | "source_changed_after_sync"
  | "invalid_metadata";

export interface FreshnessWarningItem {
  type: FreshnessWarningType;
  message: string;
  document_id?: string | null;
  tier?: string | null;
  age_days?: number | null;
  sync_age_days?: number | null;
}

interface FreshnessWarningProps {
  warnings: FreshnessWarningItem[];
}

export function FreshnessWarning({ warnings }: FreshnessWarningProps) {
  if (!warnings.length) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="mt-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-200"
    >
      <ul className="space-y-1.5">
        {warnings.map((warning, idx) => (
          <li
            key={`${warning.type}-${warning.document_id ?? "none"}-${idx}`}
            className="flex flex-wrap items-center gap-2"
          >
            <span aria-hidden="true">⚠</span>
            <FreshnessBadge
              tier={warning.tier}
              warningType={warning.type}
              ageDays={warning.age_days}
            />
            <span>{warning.message}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
