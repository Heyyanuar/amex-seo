'use client';

import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  ShieldCheck,
  Download,
  Bot,
  ArrowUpRight,
  ArrowDownRight,
  Globe,
  Smartphone,
  MousePointerClick,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useApp } from '@/components/AppProvider';
import { exportToCsv, formatDuration, formatNumber } from '@/lib/export';
import type { TimeRange, WebAnalyticsResponse } from '@/lib/types';

function AnalyticsContent() {
  const { dict, activeProject } = useApp();
  const [range, setRange] = useState<TimeRange>('30d');
  const [data, setData] = useState<WebAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const projectId = activeProject?.id || 'proj-kasirku';

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`/api/analytics?projectId=${projectId}&range=${range}`)
      .then((r) => r.json())
      .then((json: WebAnalyticsResponse) => {
        if (!cancelled) {
          setData(json);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [projectId, range]);

  const ranges: { key: TimeRange; label: string }[] = [
    { key: '7d', label: dict.common.range7d },
    { key: '30d', label: dict.common.range30d },
    { key: '6m', label: dict.common.range6m },
    { key: '12m', label: dict.common.range12m },
  ];

  const handleExport = () => {
    if (!data) return;
    exportToCsv(
      `amex-seo-analytics-${activeProject?.domain || 'project'}-${range}.csv`,
      ['Source', 'Category', 'Visitors', 'Share %', 'Delta %'],
      data.sources.map((s) => [s.source, s.category, s.visitors, s.share, s.delta])
    );
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">{dict.analytics.title}</h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-500/12 text-emerald-700 dark:text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5" />
              {dict.analytics.cookieFreeBadge}
            </span>
          </div>
          <p className="text-sm text-[var(--text-secondary)] mt-1">{dict.analytics.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
            {ranges.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => setRange(r.key)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${
                  range === r.key
                    ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleExport}
            className="px-4 py-2 rounded-full text-xs font-medium bg-[var(--surface-card)] border border-[var(--border-hairline)] hover:bg-[var(--surface-subtle)] inline-flex items-center gap-1.5 transition"
          >
            <Download className="w-3.5 h-3.5" />
            {dict.common.exportCsv}
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bento-card p-5">
          <div className="text-xs text-[var(--text-secondary)] mb-1 flex items-center justify-between">
            <span>{dict.analytics.uniqueVisitors}</span>
            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              {data?.liveVisitors ?? '—'}
            </span>
          </div>
          <div className="text-2xl font-semibold tabular-nums">
            {data ? formatNumber(data.summary.uniqueVisitors) : '—'}
          </div>
          {data && (
            <div className="text-xs text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
              +{data.summary.deltaVisitors}%
            </div>
          )}
        </div>
        <div className="bento-card p-5">
          <div className="text-xs text-[var(--text-secondary)] mb-1">{dict.analytics.totalVisits}</div>
          <div className="text-2xl font-semibold tabular-nums">
            {data ? formatNumber(data.summary.totalVisits) : '—'}
          </div>
          {data && (
            <div className="text-xs text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
              +{data.summary.deltaVisits}%
            </div>
          )}
        </div>
        <div className="bento-card p-5">
          <div className="text-xs text-[var(--text-secondary)] mb-1">{dict.analytics.viewsPerVisit}</div>
          <div className="text-2xl font-semibold tabular-nums">
            {data ? data.summary.viewsPerVisit : '—'}
          </div>
        </div>
        <div className="bento-card p-5">
          <div className="text-xs text-[var(--text-secondary)] mb-1">{dict.analytics.avgDuration}</div>
          <div className="text-2xl font-semibold tabular-nums">
            {data ? formatDuration(data.summary.avgDurationSec) : '—'}
          </div>
        </div>
        <div className="bento-card p-5 col-span-2 lg:col-span-1">
          <div className="text-xs text-[var(--text-secondary)] mb-1 flex items-center gap-1">
            <Bot className="w-3.5 h-3.5 text-violet-500" />
            {dict.analytics.aiShare}
          </div>
          <div className="text-2xl font-semibold tabular-nums text-violet-600 dark:text-violet-400">
            {data ? `${data.summary.aiTrafficShare}%` : '—'}
          </div>
        </div>
      </div>

      {/* Main Chart */}
      <div className="bento-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-base font-semibold tracking-tight">{dict.analytics.visitorsChart}</h2>
          <div className="flex items-center gap-4 text-xs text-[var(--text-secondary)]">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0071e3]" />
              {dict.analytics.totalVisits}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-violet-500" />
              AI Referrals
            </span>
          </div>
        </div>
        <div className="h-[270px] w-full">
          {loading || !data ? (
            <div className="h-full rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.timeseries} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="anVisits" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0071e3" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#0071e3" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="anAi" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#af52de" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#af52de" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(142,142,147,0.18)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#8e8e93' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#8e8e93' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '14px',
                    border: '1px solid rgba(142,142,147,0.2)',
                    background: 'var(--surface-elevated)',
                    fontSize: '12px',
                  }}
                />
                <Area type="monotone" dataKey="visits" stroke="#0071e3" strokeWidth={2.5} fill="url(#anVisits)" />
                <Area type="monotone" dataKey="aiReferrals" stroke="#af52de" strokeWidth={2} fill="url(#anAi)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Sources & Pages */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bento-card p-5 sm:p-6">
          <h2 className="text-base font-semibold tracking-tight mb-4">{dict.analytics.sourcesTitle}</h2>
          <div className="flex flex-col gap-3">
            {(data?.sources || []).map((src) => (
              <div key={src.source} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{src.source}</span>
                    {src.category === 'ai' && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-violet-500/12 text-violet-600 dark:text-violet-400">
                        {dict.analytics.aiTag}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs tabular-nums">
                    <span className="font-semibold">{formatNumber(src.visitors)}</span>
                    <span className="text-[var(--text-tertiary)] w-10 text-right">{src.share}%</span>
                    <span
                      className={`inline-flex items-center w-12 justify-end font-medium ${
                        src.delta >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                      }`}
                    >
                      {src.delta >= 0 ? (
                        <ArrowUpRight className="w-3 h-3" />
                      ) : (
                        <ArrowDownRight className="w-3 h-3" />
                      )}
                      {Math.abs(src.delta)}%
                    </span>
                  </div>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      src.category === 'ai' ? 'bg-violet-500' : 'bg-[#0071e3]'
                    }`}
                    style={{ width: `${Math.min(100, src.share * 1.8)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 bento-card p-5 sm:p-6">
          <h2 className="text-base font-semibold tracking-tight mb-4">{dict.analytics.pagesTitle}</h2>
          <div className="table-wrapper">
            <table className="text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wider text-[var(--text-tertiary)] border-b border-[var(--border-hairline)]">
                  <th className="py-2 pr-3 font-medium">{dict.analytics.colPage}</th>
                  <th className="py-2 px-3 font-medium text-right">{dict.analytics.colVisitors}</th>
                  <th className="py-2 pl-3 font-medium text-right">{dict.analytics.colBounce}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {(data?.pages || []).map((p) => (
                  <tr key={p.path}>
                    <td className="py-3 pr-3">
                      <div className="font-medium truncate max-w-[210px]">{p.title}</div>
                      <div className="text-[11px] text-[var(--text-tertiary)] font-mono truncate max-w-[210px]">
                        {p.path}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-semibold tabular-nums">
                      {formatNumber(p.visitors)}
                    </td>
                    <td className="py-3 pl-3 text-right text-xs text-[var(--text-secondary)] tabular-nums">
                      {p.bounceRate}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Countries, Devices & Custom Events */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 bento-card p-5 sm:p-6">
          <h2 className="text-base font-semibold tracking-tight mb-4 flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#0071e3]" />
            {dict.analytics.countriesTitle}
          </h2>
          <div className="flex flex-col gap-2.5">
            {(data?.countries || []).map((c) => (
              <div key={c.code} className="flex items-center justify-between text-sm">
                <span className="font-medium">{c.country}</span>
                <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                  {formatNumber(c.visitors)} ({c.share}%)
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-3 bento-card p-5 sm:p-6">
          <h2 className="text-base font-semibold tracking-tight mb-4 flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-emerald-500" />
            {dict.analytics.devicesTitle}
          </h2>
          <div className="flex flex-col gap-3">
            {(data?.devices || []).map((d) => (
              <div key={d.device} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{d.device}</span>
                  <span className="text-xs tabular-nums text-[var(--text-secondary)]">{d.share}%</span>
                </div>
                <div className="h-2 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                  <div className="h-full rounded-full bg-emerald-500" style={{ width: `${d.share}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bento-card p-5 sm:p-6">
          <h2 className="text-base font-semibold tracking-tight mb-4 flex items-center gap-2">
            <MousePointerClick className="w-4 h-4 text-amber-500" />
            {dict.analytics.eventsTitle}
          </h2>
          <div className="flex flex-col divide-y divide-[var(--border-hairline)]">
            {(data?.events || []).map((ev) => (
              <div key={ev.event} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                <span className="font-medium truncate">{ev.event}</span>
                <div className="flex items-center gap-3 text-xs tabular-nums shrink-0">
                  <span className="font-semibold">{formatNumber(ev.count)}</span>
                  <span className="px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-text)] font-medium">
                    {ev.conversionRate}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  return (
    <AppShell>
      <AnalyticsContent />
    </AppShell>
  );
}
