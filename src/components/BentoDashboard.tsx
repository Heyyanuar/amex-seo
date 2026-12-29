'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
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
  GripVertical,
  SlidersHorizontal,
  Save,
  RotateCcw,
  Eye,
  EyeOff,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Bot,
  Activity,
} from 'lucide-react';
import { useApp } from './AppProvider';
import { formatNumber } from '@/lib/export';
import type {
  BentoWidgetConfig,
  RankTrackerResponse,
  SiteAuditResponse,
  WebAnalyticsResponse,
  WidgetSize,
} from '@/lib/types';

const LAYOUT_KEY = 'amex_seo_bento_layout_v1';

const DEFAULT_LAYOUT: BentoWidgetConfig[] = [
  { id: 'healthScore', size: 'sm', visible: true },
  { id: 'visitors', size: 'sm', visible: true },
  { id: 'shareOfVoice', size: 'sm', visible: true },
  { id: 'trackedKeywords', size: 'sm', visible: true },
  { id: 'trafficTrend', size: 'lg', visible: true },
  { id: 'actionPlan', size: 'md', visible: true },
  { id: 'topKeywords', size: 'md', visible: true },
  { id: 'aiVisibility', size: 'md', visible: true },
  { id: 'coreWebVitals', size: 'md', visible: true },
];

const SIZE_COL_CLASS: Record<WidgetSize, string> = {
  sm: 'col-span-12 sm:col-span-6 xl:col-span-3',
  md: 'col-span-12 lg:col-span-6',
  lg: 'col-span-12',
};

function SortableCard({
  config,
  editMode,
  title,
  onResize,
  onHide,
  children,
}: {
  config: BentoWidgetConfig;
  editMode: boolean;
  title: string;
  onResize: (id: string, size: WidgetSize) => void;
  onHide: (id: string) => void;
  children: React.ReactNode;
}) {
  const { dict } = useApp();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: config.id,
    disabled: !editMode,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 40 : undefined,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`${SIZE_COL_CLASS[config.size]} ${
        isDragging ? 'opacity-90 scale-[1.015]' : ''
      }`}
    >
      <div
        className={`bento-card h-full p-5 sm:p-6 flex flex-col relative ${
          editMode ? 'ring-2 ring-dashed ring-[#0071e3]/45' : ''
        }`}
      >
        {editMode && (
          <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[var(--border-hairline)]">
            <button
              type="button"
              {...attributes}
              {...listeners}
              className="flex items-center gap-1.5 text-xs font-medium text-[var(--accent-text)] cursor-grab active:cursor-grabbing"
              title={dict.dashboard.dragHint}
            >
              <GripVertical className="w-4 h-4" />
              <span className="truncate">{title}</span>
            </button>
            <div className="flex items-center gap-1">
              {(['sm', 'md', 'lg'] as WidgetSize[]).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => onResize(config.id, sz)}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold uppercase transition ${
                    config.size === sz
                      ? 'bg-[#0071e3] text-white'
                      : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {sz}
                </button>
              ))}
              <button
                type="button"
                onClick={() => onHide(config.id)}
                title={dict.dashboard.hide}
                className="p-1 rounded-lg text-[var(--text-secondary)] hover:text-rose-500 hover:bg-rose-500/10 transition ml-1"
              >
                <EyeOff className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

interface GscDashboardSummary {
  connected: boolean;
  siteUrl?: string | null;
  summary?: { clicks: number; impressions: number; ctr: number; position: number } | null;
  queries?: { keyword: string; clicks: number; impressions: number; ctr: number; position: number }[];
}

export function BentoDashboard() {
  const { dict, lang, user, activeProject, showToast } = useApp();
  const [layout, setLayout] = useState<BentoWidgetConfig[]>(DEFAULT_LAYOUT);
  const [editMode, setEditMode] = useState(false);

  const [analytics, setAnalytics] = useState<WebAnalyticsResponse | null>(null);
  const [ranks, setRanks] = useState<RankTrackerResponse | null>(null);
  const [audit, setAudit] = useState<SiteAuditResponse | null>(null);
  const [gsc, setGsc] = useState<GscDashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // Load saved bento layout
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LAYOUT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as BentoWidgetConfig[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setLayout(parsed);
        }
      }
    } catch {}
  }, []);

  // Fetch all dashboard metrics
  useEffect(() => {
    const projectId = activeProject?.id || 'default';
    let cancelled = false;
    setLoading(true);

    const domainQuery = activeProject?.domain ? `&domain=${encodeURIComponent(activeProject.domain)}` : '';
    const gscPromise = user?.email
      ? fetch(`/api/gsc/data?email=${encodeURIComponent(user.email)}${domainQuery}`)
          .then((r) => r.json())
          .catch(() => null)
      : Promise.resolve(null);

    Promise.all([
      fetch(`/api/analytics?projectId=${projectId}&range=30d`).then((r) => r.json()),
      fetch(`/api/rank-tracker?projectId=${projectId}`).then((r) => r.json()),
      fetch(`/api/site-audit?projectId=${projectId}${domainQuery}`).then((r) => r.json()),
      gscPromise,
    ])
      .then(([aData, rData, sData, gData]) => {
        if (cancelled) return;
        setAnalytics(aData);
        setRanks(rData);
        setAudit(sData);
        setGsc(gData);
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });

      return () => {
      cancelled = true;
    };
  }, [activeProject?.id, activeProject?.domain, user?.email]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setLayout((items) => {
      const oldIndex = items.findIndex((i) => i.id === active.id);
      const newIndex = items.findIndex((i) => i.id === over.id);
      return arrayMove(items, oldIndex, newIndex);
    });
  };

  const handleResize = (id: string, size: WidgetSize) => {
    setLayout((prev) => prev.map((w) => (w.id === id ? { ...w, size } : w)));
  };

  const handleToggleVisible = (id: string, visible: boolean) => {
    setLayout((prev) => prev.map((w) => (w.id === id ? { ...w, visible } : w)));
  };

  const saveLayout = () => {
    try {
      localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout));
    } catch {}
    setEditMode(false);
    showToast(dict.dashboard.layoutSaved);
  };

  const resetLayout = () => {
    setLayout(DEFAULT_LAYOUT);
    try {
      localStorage.removeItem(LAYOUT_KEY);
    } catch {}
    showToast(dict.dashboard.layoutReset);
  };

  const visibleWidgets = layout.filter((w) => w.visible);
  const hiddenWidgets = layout.filter((w) => !w.visible);

  const widgetTitles: Record<string, string> = dict.dashboard.widgets;

  const renderWidgetBody = (id: string) => {
    if (loading || !analytics || !ranks || !audit) {
      return <div className="h-24 rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />;
    }

    switch (id) {
      case 'healthScore': {
        const score = audit.healthScore;
        const color = score >= 85 ? 'text-emerald-500' : score >= 70 ? 'text-amber-500' : 'text-rose-500';
        return (
          <div className="flex flex-col justify-between h-full gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {widgetTitles.healthScore}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                {audit.crawledUrls} URL
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className={`text-4xl font-semibold tracking-tight tabular-nums ${color}`}>
                {score}%
              </span>
              <span className="text-xs text-[var(--text-tertiary)]">
                {audit.counts.errors} error
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#0071e3] to-emerald-500 transition-all duration-500"
                style={{ width: `${score}%` }}
              />
            </div>
            <Link
              href="/site-audit"
              className="text-xs font-medium text-[var(--accent-text)] inline-flex items-center gap-1 hover:underline"
            >
              {dict.dashboard.openAudit}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        );
      }

      case 'visitors':
        return (
          <div className="flex flex-col justify-between h-full gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {widgetTitles.visitors}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {analytics.liveVisitors} {dict.common.live}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-semibold tracking-tight tabular-nums">
                {formatNumber(analytics.summary.uniqueVisitors)}
              </span>
              <span className="inline-flex items-center text-xs font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                <ArrowUpRight className="w-3.5 h-3.5" />
                {analytics.summary.deltaVisitors}%
              </span>
            </div>
            <div className="text-xs text-[var(--text-tertiary)]">
              {dict.dashboard.aiTraffic}:{' '}
              <span className="font-medium text-[var(--text-primary)] tabular-nums">
                {analytics.summary.aiTrafficShare}%
              </span>
            </div>
            <Link
              href="/analytics"
              className="text-xs font-medium text-[var(--accent-text)] inline-flex items-center gap-1 hover:underline"
            >
              {dict.dashboard.openAnalytics}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        );

      case 'shareOfVoice': {
        const hasGsc = Boolean(gsc?.connected && gsc.summary);
        return (
          <div className="flex flex-col justify-between h-full gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {hasGsc ? 'CTR Google (28h)' : widgetTitles.shareOfVoice}
              </span>
              {hasGsc ? (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                  GSC Live
                </span>
              ) : (
                <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                  +{ranks.summary.shareOfVoiceDelta}%
                </span>
              )}
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-semibold tracking-tight tabular-nums">
                {hasGsc ? `${gsc!.summary!.ctr}%` : `${ranks.summary.shareOfVoice}%`}
              </span>
              <span className="text-xs text-[var(--text-tertiary)]">
                {hasGsc ? `${gsc!.summary!.clicks} klik` : 'Top 10'}
              </span>
            </div>
            <div className="text-xs text-[var(--text-tertiary)]">
              {dict.dashboard.avgPosition}:{' '}
              <span className="font-medium text-[var(--text-primary)] tabular-nums">
                #{hasGsc ? gsc!.summary!.position : ranks.summary.avgPosition}
              </span>
            </div>
            <Link
              href="/rank-tracker"
              className="text-xs font-medium text-[var(--accent-text)] inline-flex items-center gap-1 hover:underline"
            >
              {dict.dashboard.openRank}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        );
      }

      case 'trackedKeywords': {
        const hasGsc = Boolean(gsc?.connected && gsc.queries);
        return (
          <div className="flex flex-col justify-between h-full gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {hasGsc ? 'Keyword Google (GSC)' : widgetTitles.trackedKeywords}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--accent-soft)] text-[var(--accent-text)] tabular-nums">
                {hasGsc ? `${gsc!.summary?.impressions || 0} impr` : `${ranks.summary.aiOverviewCount} AI`}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-semibold tracking-tight tabular-nums">
                {hasGsc ? gsc!.queries!.length : ranks.keywords.length}
              </span>
              <span className="text-xs text-[var(--text-tertiary)]">
                {hasGsc
                  ? 'ranking'
                  : `${ranks.summary.cannibalizedCount} ${dict.rankTracker.cannibalization.toLowerCase()}`}
              </span>
            </div>
            <div className="text-xs text-[var(--text-tertiary)]">
              {hasGsc ? (
                <>
                  {lang === 'id' ? 'Klik Organik' : 'Organic Clicks'}:{' '}
                  <span className="font-medium text-[var(--text-primary)] tabular-nums">
                    {gsc!.summary?.clicks || 0}
                  </span>
                </>
              ) : (
                <>
                  {dict.rankTracker.estTraffic}:{' '}
                  <span className="font-medium text-[var(--text-primary)] tabular-nums">
                    {formatNumber(ranks.summary.trafficEst)}/mo
                  </span>
                </>
              )}
            </div>
            <Link
              href="/keywords"
              className="text-xs font-medium text-[var(--accent-text)] inline-flex items-center gap-1 hover:underline"
            >
              {dict.dashboard.openKeywords}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        );
      }

      case 'trafficTrend': {
        const domain = activeProject?.domain || 'domainkamu.com';
        const snippet = `<script async src="https://amexseo.my.id/analytics.js" data-site="${domain}"></script>`;
        return (
          <div className="flex flex-col gap-4 h-full">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold tracking-tight">{widgetTitles.trafficTrend}</h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  {domain} • {dict.common.range30d}
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#0071e3]" />
                  {dict.analytics.uniqueVisitors}
                </span>
                <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <span className="w-2.5 h-2.5 rounded-full bg-violet-500" />
                  AI Search
                </span>
              </div>
            </div>
            {analytics.timeseries.length === 0 ? (
              <div className="rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] p-6 flex flex-col items-center justify-center text-center gap-3 min-h-[190px]">
                <p className="text-sm font-medium">
                  {lang === 'id'
                    ? `Belum ada data kunjungan untuk ${domain}`
                    : `No traffic events yet for ${domain}`}
                </p>
                <p className="text-xs text-[var(--text-secondary)] max-w-[520px]">
                  {lang === 'id'
                    ? 'Tempelkan 1 baris script cookie-free ini di dalam <head> website Anda agar grafik kunjungan & AI Search otomatis terisi.'
                    : 'Paste this 1-line cookie-free script inside your website <head> to start streaming live traffic & AI Search data.'}
                </p>
                <code className="text-[11px] font-mono px-3 py-2 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] max-w-full overflow-x-auto">
                  {snippet}
                </code>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(snippet);
                    showToast(dict.common.copied);
                  }}
                  className="px-4 py-1.5 rounded-full text-xs font-medium bg-[#0071e3] text-white hover:bg-[#0077ed] transition"
                >
                  {lang === 'id' ? 'Salin Script Analytics' : 'Copy Analytics Script'}
                </button>
              </div>
            ) : (
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics.timeseries} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="gradVisitors" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0071e3" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#0071e3" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="gradAi" x1="0" y1="0" x2="0" y2="1">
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
                    <Area type="monotone" dataKey="visitors" stroke="#0071e3" strokeWidth={2.5} fill="url(#gradVisitors)" />
                    <Area type="monotone" dataKey="aiReferrals" stroke="#af52de" strokeWidth={2} fill="url(#gradAi)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        );
      }

      case 'actionPlan': {
        const topIssues = audit.issues.filter((i) => !i.fixed).slice(0, 3);
        return (
          <div className="flex flex-col gap-4 h-full">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#0071e3]" />
                <h3 className="text-base font-semibold tracking-tight">{widgetTitles.actionPlan}</h3>
              </div>
              <Link href="/site-audit" className="text-xs font-medium text-[var(--accent-text)] hover:underline">
                {dict.common.viewAll}
              </Link>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed p-3.5 rounded-2xl bg-[var(--accent-soft)]">
              {lang === 'id' ? audit.summaryRecommendationId : audit.summaryRecommendationEn}
            </p>
            <div className="flex flex-col gap-2.5">
              {topIssues.length === 0 ? (
                audit.counts.errors > 0 ? (
                  <Link
                    href="/site-audit"
                    className="flex items-center justify-between gap-2 text-xs text-[var(--accent-text)] font-medium p-3 rounded-2xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] transition"
                  >
                    <span>
                      {lang === 'id'
                        ? `Scan ulang di Site Audit untuk melihat detail ${audit.counts.errors} temuan.`
                        : `Re-scan in Site Audit to inspect ${audit.counts.errors} findings.`}
                    </span>
                    <ArrowUpRight className="w-4 h-4 shrink-0" />
                  </Link>
                ) : (
                  <div className="flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400 p-3 rounded-2xl bg-emerald-500/10">
                    <CheckCircle2 className="w-4 h-4" />
                    {audit.lastCrawledAt
                      ? lang === 'id'
                        ? 'Tidak ada isu prioritas pada scan terakhir.'
                        : 'No priority issues found in the latest scan.'
                      : lang === 'id'
                      ? 'Jalankan Live Site Audit untuk melihat rekomendasi SEO.'
                      : 'Run a Live Site Audit to get SEO recommendations.'}
                  </div>
                )
              ) : (
                topIssues.map((iss) => (
                  <div
                    key={iss.id}
                    className="flex items-start justify-between gap-3 p-3 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)]"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <AlertTriangle
                        className={`w-4 h-4 mt-0.5 shrink-0 ${
                          iss.severity === 'error' ? 'text-rose-500' : 'text-amber-500'
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">
                          {lang === 'id' ? iss.titleId : iss.titleEn}
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)] line-clamp-1">
                          {lang === 'id' ? iss.solutionId : iss.solutionEn}
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] font-medium tabular-nums text-[var(--text-tertiary)] shrink-0">
                      {iss.affectedUrls} URL
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        );
      }

      case 'topKeywords': {
        const gscQueries = gsc?.connected && gsc.queries ? gsc.queries : [];
        return (
          <div className="flex flex-col gap-4 h-full">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold tracking-tight">{widgetTitles.topKeywords}</h3>
                {gscQueries.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                    GSC Live
                  </span>
                )}
              </div>
              <Link href="/rank-tracker" className="text-xs font-medium text-[var(--accent-text)] hover:underline">
                {dict.common.viewAll}
              </Link>
            </div>
            <div className="flex flex-col divide-y divide-[var(--border-hairline)]">
              {gscQueries.length > 0 ? (
                gscQueries.slice(0, 6).map((q) => (
                  <div key={q.keyword} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{q.keyword}</div>
                      <div className="text-[11px] text-[var(--text-tertiary)] tabular-nums">
                        {q.clicks} klik • {q.impressions} impresi • CTR {q.ctr}%
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent-text)] text-xs font-semibold tabular-nums shrink-0">
                      #{q.position}
                    </span>
                  </div>
                ))
              ) : ranks.keywords.length === 0 ? (
                <div className="py-6 flex flex-col items-center text-center gap-3">
                  <p className="text-xs text-[var(--text-secondary)]">
                    {lang === 'id'
                      ? 'Belum ada keyword yang dipantau untuk proyek ini.'
                      : 'No keywords tracked for this project yet.'}
                  </p>
                  <div className="flex flex-wrap gap-2 justify-center">
                    <Link
                      href="/keywords"
                      className="px-4 py-1.5 rounded-full text-xs font-medium bg-[#0071e3] text-white hover:bg-[#0077ed] transition"
                    >
                      {lang === 'id' ? 'Riset Keyword' : 'Explore Keywords'}
                    </Link>
                    <Link
                      href="/rank-tracker"
                      className="px-4 py-1.5 rounded-full text-xs font-medium bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] transition"
                    >
                      {lang === 'id' ? '+ Tambah Manual' : '+ Add Keyword'}
                    </Link>
                  </div>
                </div>
              ) : (
                ranks.keywords.slice(0, 5).map((kw) => {
                const delta = kw.previousDesktop - kw.positionDesktop;
                return (
                  <div key={kw.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{kw.keyword}</div>
                      <div className="text-[11px] text-[var(--text-tertiary)] truncate">{kw.rankingUrl}</div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                        {formatNumber(kw.volume)}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-[var(--surface-subtle)] text-xs font-semibold tabular-nums">
                        #{kw.positionDesktop}
                      </span>
                      <span
                        className={`text-xs font-medium tabular-nums inline-flex items-center w-9 justify-end ${
                          delta > 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : delta < 0
                            ? 'text-rose-500'
                            : 'text-[var(--text-tertiary)]'
                        }`}
                      >
                        {delta > 0 ? (
                          <>
                            <ArrowUpRight className="w-3 h-3" />
                            {delta}
                          </>
                        ) : delta < 0 ? (
                          <>
                            <ArrowDownRight className="w-3 h-3" />
                            {Math.abs(delta)}
                          </>
                        ) : (
                          '—'
                        )}
                      </span>
                    </div>
                  </div>
                );
              })
              )}
            </div>
          </div>
        );
      }

      case 'aiVisibility': {
        const aiSources = analytics.sources.filter((s) => s.category === 'ai');
        return (
          <div className="flex flex-col gap-4 h-full">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bot className="w-4 h-4 text-violet-500" />
                <h3 className="text-base font-semibold tracking-tight">{widgetTitles.aiVisibility}</h3>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-violet-500/10 text-violet-600 dark:text-violet-400 tabular-nums">
                {analytics.summary.aiTrafficShare}% share
              </span>
            </div>
            <div className="flex flex-col gap-3">
              {aiSources.length === 0 ? (
                <div className="p-4 rounded-2xl bg-[var(--surface-subtle)] text-xs text-[var(--text-secondary)] leading-relaxed">
                  {lang === 'id'
                    ? 'Menunggu trafik referral dari ChatGPT, Perplexity, Gemini, Claude, atau Copilot lewat script analytics.js.'
                    : 'Waiting for referral traffic from ChatGPT, Perplexity, Gemini, Claude, or Copilot via analytics.js.'}
                </div>
              ) : (
                aiSources.map((src) => (
                  <div key={src.source} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium">{src.source}</span>
                      <span className="tabular-nums text-[var(--text-secondary)]">
                        {formatNumber(src.visitors)} •{' '}
                        <span className="text-emerald-600 dark:text-emerald-400">+{src.delta}%</span>
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-violet-500 to-[#0071e3]"
                        style={{ width: `${Math.min(100, src.share * 14)}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="mt-auto pt-2 text-[11px] text-[var(--text-tertiary)] flex items-center justify-between border-t border-[var(--border-hairline)]">
              <span>Google AI Overviews</span>
              <span className="font-medium text-[var(--text-primary)] tabular-nums">
                {ranks.summary.aiOverviewCount} / {ranks.keywords.length} keywords
              </span>
            </div>
          </div>
        );
      }

      case 'coreWebVitals':
        return (
          <div className="flex flex-col gap-4 h-full">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-500" />
                <h3 className="text-base font-semibold tracking-tight">{widgetTitles.coreWebVitals}</h3>
              </div>
              <Link href="/site-audit" className="text-xs font-medium text-[var(--accent-text)] hover:underline">
                {dict.common.viewAll}
              </Link>
            </div>
            {audit.coreWebVitals.length === 0 ? (
              <div className="p-4 rounded-2xl bg-[var(--surface-subtle)] flex items-center justify-between gap-3">
                <span className="text-xs text-[var(--text-secondary)]">
                  {lang === 'id'
                    ? 'Jalankan Live Site Audit untuk mendapatkan LCP, CLS, dan INP asli dari Google PageSpeed.'
                    : 'Run Live Site Audit to fetch real LCP, CLS, and INP from Google PageSpeed.'}
                </span>
                <Link
                  href="/site-audit"
                  className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-[#0071e3] text-white shrink-0"
                >
                  Scan
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                {audit.coreWebVitals.map((cwv) => {
                  const badgeClass =
                    cwv.status === 'good'
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : cwv.status === 'needs_improvement'
                      ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                      : 'bg-rose-500/10 text-rose-500';
                  const statusLabel =
                    cwv.status === 'good'
                      ? dict.siteAudit.statusGood
                      : cwv.status === 'needs_improvement'
                      ? dict.siteAudit.statusWarn
                      : dict.siteAudit.statusPoor;
                  return (
                    <div
                      key={cwv.metric}
                      className="p-3.5 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] flex flex-col gap-1.5"
                    >
                      <span className="text-[11px] font-medium text-[var(--text-tertiary)]">{cwv.metric}</span>
                      <span className="text-xl font-semibold tracking-tight tabular-nums">
                        {cwv.value}
                        <span className="text-xs font-normal text-[var(--text-tertiary)] ml-0.5">{cwv.unit}</span>
                      </span>
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full w-fit ${badgeClass}`}>
                        {statusLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header & Layout Controls */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">{dict.dashboard.title}</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">{dict.dashboard.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 no-print">
          {editMode ? (
            <>
              <button
                type="button"
                onClick={resetLayout}
                className="px-4 py-2 rounded-full text-xs font-medium bg-[var(--surface-card)] border border-[var(--border-hairline)] hover:bg-[var(--surface-subtle)] inline-flex items-center gap-1.5 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {dict.dashboard.resetLayout}
              </button>
              <button
                type="button"
                onClick={saveLayout}
                className="px-4 py-2 rounded-full text-xs font-medium bg-[#0071e3] text-white hover:bg-[#0077ed] inline-flex items-center gap-1.5 transition shadow-sm"
              >
                <Save className="w-3.5 h-3.5" />
                {dict.dashboard.saveLayout}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setEditMode(true)}
              className="px-4 py-2 rounded-full text-xs font-medium bg-[var(--surface-card)] border border-[var(--border-hairline)] hover:bg-[var(--surface-subtle)] inline-flex items-center gap-1.5 transition shadow-sm"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {dict.dashboard.customize}
            </button>
          )}
        </div>
      </div>

      {/* Hidden Widgets Bar (when customizing) */}
      {editMode && hiddenWidgets.length > 0 && (
        <div className="bento-card p-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[var(--text-secondary)] mr-2">
            {dict.dashboard.hiddenWidgets}:
          </span>
          {hiddenWidgets.map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => handleToggleVisible(w.id, true)}
              className="px-3 py-1 rounded-full text-xs font-medium bg-[var(--accent-soft)] text-[var(--accent-text)] inline-flex items-center gap-1.5 hover:opacity-85 transition"
            >
              <Eye className="w-3.5 h-3.5" />
              {widgetTitles[w.id]}
            </button>
          ))}
        </div>
      )}

      {/* Drag-and-Drop Bento Grid */}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={visibleWidgets.map((w) => w.id)} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-12 gap-4 sm:gap-5">
            {visibleWidgets.map((w) => (
              <SortableCard
                key={w.id}
                config={w}
                editMode={editMode}
                title={widgetTitles[w.id] || w.id}
                onResize={handleResize}
                onHide={(id) => handleToggleVisible(id, false)}
              >
                {renderWidgetBody(w.id)}
              </SortableCard>
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {/* Actionable Growth Row: Social & AI Referrals + Quick Wins Hari Ini */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Social & AI Referrals Card */}
        <div className="lg:col-span-6 bento-card p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold tracking-tight flex items-center gap-2">
                <Bot className="w-4 h-4 text-violet-500" />
                {lang === 'id' ? 'Social & AI Referrals' : 'Social & AI Referrals'}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                {lang === 'id'
                  ? 'Trafik dari Threads, IG, TikTok, YouTube, FB & mesin AI (30 hari).'
                  : 'Traffic from Threads, IG, TikTok, YouTube, FB & AI assistants (30d).'}
              </p>
            </div>
            <Link
              href="/analytics"
              className="text-xs font-medium text-[#0071e3] hover:underline whitespace-nowrap"
            >
              {lang === 'id' ? 'Lihat Semua →' : 'View All →'}
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
            {(['Threads', 'Instagram', 'TikTok', 'YouTube', 'Facebook'] as const).map((plat) => {
              const matched = (analytics?.sources || []).find((s) =>
                String(s.source || '').toLowerCase().includes(plat.toLowerCase())
              );
              return (
                <div
                  key={plat}
                  className="p-3 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] flex flex-col gap-0.5"
                >
                  <span className="text-[var(--text-secondary)]">{plat}</span>
                  <span className="text-lg font-semibold tabular-nums">
                    {matched ? matched.visitors : 0}
                  </span>
                </div>
              );
            })}
            <div className="p-3 rounded-2xl bg-violet-500/10 border border-violet-500/20 flex flex-col gap-0.5">
              <span className="text-violet-600 dark:text-violet-400 font-medium">AI Search</span>
              <span className="text-lg font-semibold tabular-nums text-violet-700 dark:text-violet-300">
                {(analytics?.sources || [])
                  .filter((s) => s.category === 'ai')
                  .reduce((sum, s) => sum + (Number(s.visitors) || 0), 0)}
              </span>
            </div>
          </div>
        </div>

        {/* Quick Wins & Daily Recommendations Card */}
        <div className="lg:col-span-6 bento-card p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold tracking-tight flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-500" />
                {lang === 'id' ? 'Quick Wins & Rekomendasi Hari Ini' : 'Quick Wins & Today’s Actions'}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                {lang === 'id'
                  ? 'Langkah prioritas gabungan dari Site Audit, GSC & GEO.'
                  : 'Prioritized actions combined from Site Audit, GSC & GEO.'}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 text-xs">
            {(() => {
              const items: { title: string; desc: string; href: string; cta: string; badge: string }[] = [];
              const pendingIssue = (audit?.issues || []).find((i) => !i.fixed);
              if (pendingIssue) {
                items.push({
                  badge: 'Site Audit',
                  title: lang === 'id' ? pendingIssue.titleId : pendingIssue.titleEn,
                  desc: lang === 'id' ? pendingIssue.solutionId : pendingIssue.solutionEn,
                  href: '/site-audit',
                  cta: lang === 'id' ? 'Perbaiki' : 'Fix',
                });
              }
              const gscWin = (gsc?.queries || [])
                .filter((q) => q.position >= 4 && q.position <= 20)
                .sort((a, b) => b.impressions - a.impressions)[0];
              if (gscWin) {
                items.push({
                  badge: 'GSC Quick Win',
                  title: `"${gscWin.keyword}" (#${gscWin.position})`,
                  desc:
                    lang === 'id'
                      ? `${gscWin.impressions} impresi di Google — tambahkan FAQ/subjudul untuk naik ke Top 3.`
                      : `${gscWin.impressions} impressions — add an FAQ or section to push into Top 3.`,
                  href: '/rank-tracker',
                  cta: lang === 'id' ? 'Pantau' : 'Track',
                });
              }
              if (items.length < 3) {
                items.push({
                  badge: 'GEO & AEO',
                  title:
                    lang === 'id'
                      ? 'Pastikan file /llms.txt & Schema JSON-LD aktif'
                      : 'Ensure /llms.txt & JSON-LD Schema are live',
                  desc:
                    lang === 'id'
                      ? 'Salin template /llms.txt otomatis di halaman Site Audit agar website mudah dikutip AI.'
                      : 'Copy the auto-generated /llms.txt template in Site Audit for AI citations.',
                  href: '/site-audit',
                  cta: lang === 'id' ? 'Buka' : 'Open',
                });
              }
              return items.slice(0, 3).map((it) => (
                <div
                  key={it.title}
                  className="p-3.5 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--accent-soft)] text-[var(--accent-text)]">
                      {it.badge}
                    </span>
                    <div className="font-semibold text-[var(--text-primary)] mt-1 truncate">
                      {it.title}
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 leading-relaxed line-clamp-2">
                      {it.desc}
                    </p>
                  </div>
                  <Link
                    href={it.href}
                    className="px-3 py-1.5 rounded-full text-[11px] font-medium bg-[#0071e3] hover:bg-[#0077ed] text-white shrink-0 transition"
                  >
                    {it.cta}
                  </Link>
                </div>
              ));
            })()}
          </div>
        </div>
      </div>
    </div>
  );
}
