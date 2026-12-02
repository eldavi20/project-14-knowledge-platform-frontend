'use client';

import React from 'react';
import { AlertTriangle, ShieldAlert, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface LeakGaugeProps {
  rate: number;
  label?: string;
  className?: string;
}

const ARC_RADIUS = 80;
const ARC_LENGTH = Math.PI * ARC_RADIUS;

function clampRate(rate: number): number {
  if (!Number.isFinite(rate)) {
    return 0;
  }
  return Math.min(100, Math.max(0, rate));
}

function formatRate(rate: number): string {
  if (rate === 0) {
    return '0%';
  }
  return `${Number(rate.toFixed(2))}%`;
}

export function LeakGauge({
  rate,
  label = 'Permission Leakage Rate',
  className,
}: LeakGaugeProps) {
  const clampedRate = clampRate(rate);
  const progressLength = (clampedRate / 100) * ARC_LENGTH;
  const strokeDashoffset = ARC_LENGTH - progressLength;

  const severity =
    clampedRate === 0 ? 'passing' : clampedRate <= 5 ? 'warning' : 'critical';

  const statusConfig = {
    passing: {
      text: 'Zero Leakage — Passing',
      strokeClass: 'stroke-emerald-500',
      valueClass: 'text-emerald-600',
      badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
      Icon: ShieldCheck,
    },
    warning: {
      text: 'Warning — Leakage Detected',
      strokeClass: 'stroke-amber-500',
      valueClass: 'text-amber-600',
      badgeClass: 'border-amber-200 bg-amber-50 text-amber-700',
      Icon: AlertTriangle,
    },
    critical: {
      text: 'Critical — Leakage Exceeds Threshold',
      strokeClass: 'stroke-red-600',
      valueClass: 'text-red-600',
      badgeClass: 'border-red-200 bg-red-50 text-red-700',
      Icon: ShieldAlert,
    },
  }[severity];

  const { Icon } = statusConfig;

  return (
    <div
      data-testid="leak-gauge"
      data-severity={severity}
      role="meter"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clampedRate}
      aria-label={label}
      className={cn(
        'flex flex-col items-center justify-between rounded-lg border border-gray-200 bg-gray-50 p-5 text-center',
        className
      )}
    >
      <p className="text-sm font-medium text-gray-700">{label}</p>

      <div className="relative mt-2 w-full max-w-[220px]">
        <svg
          viewBox="0 0 200 115"
          className="w-full h-auto overflow-visible"
          aria-hidden="true"
        >
          {/* Background track arc */}
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            strokeWidth="16"
            strokeLinecap="round"
            className={
              severity === 'passing' ? 'stroke-emerald-100' : 'stroke-gray-200'
            }
          />
          {/* Foreground progress arc */}
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            strokeWidth="16"
            strokeLinecap="round"
            strokeDasharray={ARC_LENGTH}
            strokeDashoffset={strokeDashoffset}
            className={cn(
              'transition-all duration-500 ease-out',
              statusConfig.strokeClass
            )}
          />
        </svg>

        <div className="pointer-events-none absolute inset-x-0 bottom-1 flex flex-col items-center">
          <span
            data-testid="leak-gauge-value"
            className={cn('text-3xl font-bold tracking-tight', statusConfig.valueClass)}
          >
            {formatRate(clampedRate)}
          </span>
          <span className="text-xs text-gray-500">Target: 0%</span>
        </div>
      </div>

      <div
        data-testid="leak-gauge-status"
        className={cn(
          'mt-3 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium',
          statusConfig.badgeClass
        )}
      >
        <Icon className="size-3.5 shrink-0" aria-hidden="true" />
        <span>{statusConfig.text}</span>
      </div>
    </div>
  );
}
