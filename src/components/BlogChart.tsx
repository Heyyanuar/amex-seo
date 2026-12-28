'use client';

import React from 'react';
import type { BlogChartBar } from '@/lib/blog';

export function BlogChart({
  title,
  subtitle,
  xAxisLabel,
  bars,
  footnote,
}: {
  title: string;
  subtitle: string;
  xAxisLabel: string;
  bars: BlogChartBar[];
  footnote?: string;
}) {
  return (
    <figure className="my-8 rounded-3xl bg-[#f8f9fb] dark:bg-[var(--surface-subtle)] border border-[var(--border-hairline)] p-6 sm:p-8 shadow-sm">
      <div className="mb-6">
        <figcaption className="text-base sm:text-lg font-semibold tracking-tight text-[var(--text-primary)]">
          {title}
        </figcaption>
        <p className="text-xs text-[var(--text-secondary)] mt-1">{subtitle}</p>
      </div>

      <div className="flex flex-col gap-3.5">
        {bars.map((bar) => (
          <div key={bar.label} className="grid grid-cols-12 items-center gap-3">
            <div className="col-span-5 sm:col-span-4 text-xs sm:text-[13px] font-medium text-[var(--text-primary)] leading-snug">
              {bar.label}
            </div>
            <div className="col-span-7 sm:col-span-8 flex items-center gap-2.5">
              <div className="flex-1 h-6 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-hairline)] overflow-hidden relative">
                <div
                  className="h-full rounded-r-md transition-all duration-700"
                  style={{ width: `${bar.value}%`, backgroundColor: bar.color }}
                />
              </div>
              <span className="text-xs font-semibold tabular-nums text-[var(--text-primary)] w-9 text-right shrink-0">
                {bar.displayValue}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 pt-4 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
        <div className="text-[11px] text-[var(--text-tertiary)]">
          <span className="font-medium text-[var(--text-secondary)]">{xAxisLabel}</span>
          {footnote ? ` • ${footnote}` : ''}
        </div>
        <div className="inline-flex items-center gap-1.5 opacity-90">
          <img src="/logo.jpg" alt="AMEX SEO" className="w-4 h-4 rounded object-cover" />
          <span className="text-xs font-semibold tracking-tight text-[var(--text-primary)]">
            AMEX <span className="text-[#0071e3]">SEO</span>
          </span>
        </div>
      </div>
    </figure>
  );
}
