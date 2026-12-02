"use client";

import type { FreshnessWarningType } from "./FreshnessWarning";

export type FreshnessBadgeTier =
  | "fresh"
  | "aging"
  | "stale"
  | "not_auto_classified";

interface FreshnessBadgeProps {
  tier?: string | null;
  warningType?: FreshnessWarningType | null;
  ageDays?: number | null;
}

const BADGE_CONFIG: Record<
  string,
  { label: string; className: string }
> = {
  stale: {
    label: "Stale",
    className: "border-red-500/40 bg-red-500/15 text-red-200",
  },
  aging: {
    label: "Aging",
    className: "border-amber-500/40 bg-amber-500/15 text-amber-200",
  },
  fresh: {
    label: "Fresh",
    className: "border-emerald-500/40 bg-emerald-500/15 text-emerald-200",
  },
  not_auto_classified: {
    label: "Unclassified",
    className: "border-slate-500/40 bg-slate-500/15 text-slate-300",
  },
  out_of_sync: {
    label: "Out of sync",
    className: "border-orange-500/40 bg-orange-500/15 text-orange-200",
  },
};

function resolveBadgeKey(
  tier?: string | null,
  warningType?: FreshnessWarningType | null
): string | null {
  if (
    warningType === "index_stale" ||
    warningType === "source_changed_after_sync"
  ) {
    return "out_of_sync";
  }
  if (warningType === "stale_source") {
    return "stale";
  }
  if (warningType === "aging_source") {
    return "aging";
  }
  if (warningType === "invalid_metadata") {
    return "out_of_sync";
  }

  const normalized = tier?.trim().toLowerCase();
  if (normalized && normalized in BADGE_CONFIG) {
    return normalized;
  }
  return null;
}

export function FreshnessBadge({
  tier,
  warningType,
  ageDays,
}: FreshnessBadgeProps) {
  const key = resolveBadgeKey(tier, warningType);
  if (!key) {
    return null;
  }

  const style = BADGE_CONFIG[key];
  const ageSuffix =
    typeof ageDays === "number" && Number.isFinite(ageDays)
      ? ` (${ageDays}d)`
      : "";

  return (
    <span
      className={`inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-medium ${style.className}`}
    >
      {style.label}
      {ageSuffix}
    </span>
  );
}
