'use client';

import React, { useCallback, useEffect, useState } from 'react';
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
  Search,
  Download,
  HelpCircle,
  Layers,
  Plus,
  Check,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useApp } from '@/components/AppProvider';
import { exportToCsv, formatNumber } from '@/lib/export';
import type { FrequencyRating, KeywordResearchResponse, TimeRange } from '@/lib/types';

function RatingBadge({ rating, label }: { rating: FrequencyRating; label: string }) {
  const cls =
    rating === 'very_frequent'
      ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border-emerald-500/20'
      : rating === 'frequent'
      ? 'bg-[#0071e3]/12 text-[#0066cc] dark:text-[#409cff] border-[#0071e3]/20'
      : 'bg-slate-500/12 text-slate-600 dark:text-slate-300 border-slate-500/20';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border whitespace-nowrap ${cls}`}>
      {label}
    </span>
  );
}

function KdPill({ kd }: { kd: number }) {
  const color =
    kd >= 50
      ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
      : kd >= 30
      ? 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
      : 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400';
  return (
    <span className={`inline-flex items-center justify-center min-w-[34px] px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${color}`}>
      {kd}
    </span>
  );
}

const KW_SESSION_KEY = 'amex_seo_last_kw_state_v1';

function KeywordsContent() {
  const { dict, lang, activeProject, showToast, consumeDailyQuota } = useApp();
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const [range, setRange] = useState<TimeRange>('30d');
  const [matchMode, setMatchMode] = useState<'all' | 'phrase'>('all');
  const [ratingFilter, setRatingFilter] = useState<'all' | FrequencyRating>('all');
  const [viewTab, setViewTab] = useState<'keywords' | 'clusters'>('keywords');
  const [data, setData] = useState<KeywordResearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [trackedSet, setTrackedSet] = useState<Set<string>>(new Set());
  const skipNextFetchRef = React.useRef(false);

  // Restore last keyword search within the current browser tab when switching sidebar pages
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(KW_SESSION_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as {
        input?: string;
        query?: string;
        range?: TimeRange;
        data?: KeywordResearchResponse;
      };
      if (saved.query && saved.data) {
        skipNextFetchRef.current = true;
        setInput(saved.input || saved.query);
        setQuery(saved.query);
        if (saved.range) setRange(saved.range);
        setData(saved.data);
      }
    } catch {}
  }, []);

  const fetchKeywords = useCallback(async (q: string, r: TimeRange, l: string) => {
    if (!q.trim()) {
      setData(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/keywords?q=${encodeURIComponent(q)}&range=${r}&lang=${l}`);
      const json = (await res.json()) as KeywordResearchResponse;
      setData(json);
      try {
        sessionStorage.setItem(
          KW_SESSION_KEY,
          JSON.stringify({ input: q, query: q, range: r, data: json })
        );
      } catch {}
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!query.trim()) return;
    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false;
      return;
    }
    fetchKeywords(query, range, lang);
  }, [query, range, lang, fetchKeywords]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    if (!consumeDailyQuota('keyword')) return;
    setQuery(input.trim());
  };

  const handleTrack = async (kw: string) => {
    const projectId = activeProject?.id || 'default';
    await fetch('/api/rank-tracker', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId, keyword: kw }),
    });
    setTrackedSet((prev) => new Set(prev).add(kw));
    showToast(
      lang === 'id' ? `"${kw}" ditambahkan ke Rank Tracker` : `"${kw}" added to Rank Tracker`
    );
  };

  const filteredKeywords = (data?.keywords || []).filter((kw) => {
    if (matchMode === 'phrase' && kw.matchType === 'terms') return false;
    if (ratingFilter !== 'all' && kw.rating !== ratingFilter) return false;
    return true;
  });

  const filteredQuestions = (data?.questions || []).filter((q) => {
    if (ratingFilter !== 'all' && q.rating !== ratingFilter) return false;
    return true;
  });

  const handleExport = () => {
    if (!data) return;
    exportToCsv(
      `amex-seo-keywords-${query.replace(/\s+/g, '-')}-${range}.csv`,
      ['Keyword', 'Volume', 'Rating', 'KD', 'Traffic Potential', 'Intent', 'Cluster'],
      filteredKeywords.map((k) => [
        k.keyword,
        k.volume,
        dict.ratings[k.rating],
        k.kd,
        k.trafficPotential,
        dict.intents[k.intent],
        k.cluster,
      ])
    );
  };

  const ranges: { key: TimeRange; label: string }[] = [
    { key: '7d', label: dict.common.range7d },
    { key: '30d', label: dict.common.range30d },
    { key: '6m', label: dict.common.range6m },
    { key: '12m', label: dict.common.range12m },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">{dict.keywords.title}</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">{dict.keywords.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="px-4 py-2 rounded-full text-xs font-medium bg-[var(--surface-card)] border border-[var(--border-hairline)] hover:bg-[var(--surface-subtle)] inline-flex items-center gap-1.5 transition shadow-sm"
        >
          <Download className="w-3.5 h-3.5" />
          {dict.common.exportCsv}
        </button>
      </div>

      {/* Search Bar & Range Selector */}
      <div className="bento-card p-4 sm:p-5 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <form onSubmit={handleSearch} className="flex-1 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={dict.keywords.inputPlaceholder}
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-sm focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-full bg-[#0071e3] hover:bg-[#0077ed] text-white text-sm font-medium transition whitespace-nowrap shadow-sm"
          >
            {dict.keywords.analyze}
          </button>
        </form>

        <div className="flex items-center p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] w-fit">
          {ranges.map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => setRange(r.key)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition whitespace-nowrap ${
                range === r.key
                  ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bento-card p-5">
          <div className="text-xs text-[var(--text-secondary)] mb-1">{dict.keywords.totalVolume}</div>
          <div className="text-2xl sm:text-3xl font-semibold tabular-nums">
            {data ? formatNumber(data.summary.totalVolume) : '—'}
          </div>
        </div>
        <div className="bento-card p-5">
          <div className="text-xs text-[var(--text-secondary)] mb-1">{dict.keywords.totalIdeas}</div>
          <div className="text-2xl sm:text-3xl font-semibold tabular-nums">
            {data ? data.summary.totalKeywords : '—'}
          </div>
        </div>
        <div className="bento-card p-5">
          <div className="text-xs text-[var(--text-secondary)] mb-1">{dict.keywords.avgKd}</div>
          <div className="text-2xl sm:text-3xl font-semibold tabular-nums">
            {data ? `${data.summary.avgKd}/100` : '—'}
          </div>
        </div>
        <div className="bento-card p-5">
          <div className="text-xs text-[var(--text-secondary)] mb-1 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-violet-500" />
            {dict.keywords.aiOverviewRate}
          </div>
          <div className="text-2xl sm:text-3xl font-semibold tabular-nums">
            {data ? `${data.summary.aiOverviewRate}%` : '—'}
          </div>
        </div>
      </div>

      {/* Trend Chart */}
      {data && (
        <div className="bento-card p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold tracking-tight">
              {dict.keywords.trendTitle}: <span className="text-[var(--accent-text)]">&ldquo;{data.query}&rdquo;</span>
            </h2>
            <span className="text-xs text-[var(--text-tertiary)]">{data.country}</span>
          </div>
          <div className="h-[190px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.overallTrend} margin={{ top: 5, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="kwTrend" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0071e3" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#0071e3" stopOpacity={0} />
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
                <Area type="monotone" dataKey="volume" stroke="#0071e3" strokeWidth={2.5} fill="url(#kwTrend)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Golden Opportunity Keyword Recommendations */}
      {data && data.keywords.length > 0 && (() => {
        const recs = [...data.keywords]
          .sort((a, b) => (b.volume / (b.kd + 5)) - (a.volume / (a.kd + 5)))
          .slice(0, 3);
        return (
          <div className="bento-card p-5 sm:p-6 flex flex-col gap-3 border border-emerald-500/20">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm sm:text-base font-semibold tracking-tight flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-500" />
                  {lang === 'id' ? 'Rekomendasi Keyword Peluang Terbaik' : 'Top Opportunity Keywords'}
                </h2>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  {lang === 'id'
                    ? 'Dipilih otomatis berdasarkan rasio volume pencarian tertinggi dengan persaingan (KD) paling rendah.'
                    : 'Automatically ranked by highest search volume relative to lowest Keyword Difficulty.'}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {recs.map((kw) => {
                const isTracked = trackedSet.has(kw.keyword);
                const reason =
                  kw.kd <= 30
                    ? lang === 'id'
                      ? 'Sering dicari & persaingan rendah — cocok untuk artikel baru.'
                      : 'High interest & low competition — ideal for a new page.'
                    : lang === 'id'
                    ? 'Volume kuat — potensial dijadikan halaman utama/perbandingan.'
                    : 'Strong search demand — great for a core landing page.';
                return (
                  <div
                    key={kw.id}
                    className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-semibold leading-snug">{kw.keyword}</span>
                        <KdPill kd={kw.kd} />
                      </div>
                      <div className="text-xs text-[var(--text-tertiary)] mt-1 tabular-nums">
                        {formatNumber(kw.volume)} / bln
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-1.5 leading-relaxed">
                        {reason}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isTracked}
                      onClick={() => handleTrack(kw.keyword)}
                      className={`w-full py-1.5 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1 transition ${
                        isTracked
                          ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                          : 'bg-[#0071e3] hover:bg-[#0077ed] text-white'
                      }`}
                    >
                      {isTracked ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      {isTracked
                        ? lang === 'id' ? 'Dipantau' : 'Tracked'
                        : lang === 'id' ? 'Pantau Keyword Ini' : 'Track Keyword'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* Filter Bar & Tab Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={() => setViewTab('keywords')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition ${
              viewTab === 'keywords'
                ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-sm'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            {dict.keywords.matchingTerms}
          </button>
          <button
            type="button"
            onClick={() => setViewTab('clusters')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition inline-flex items-center gap-1.5 ${
              viewTab === 'clusters'
                ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-sm'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            {dict.keywords.clustersTitle}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {viewTab === 'keywords' && (
            <div className="flex items-center p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
              <button
                type="button"
                onClick={() => setMatchMode('all')}
                className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                  matchMode === 'all' ? 'bg-[var(--surface-elevated)] shadow-sm' : 'text-[var(--text-secondary)]'
                }`}
              >
                {dict.keywords.matchAll}
              </button>
              <button
                type="button"
                onClick={() => setMatchMode('phrase')}
                className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                  matchMode === 'phrase' ? 'bg-[var(--surface-elevated)] shadow-sm' : 'text-[var(--text-secondary)]'
                }`}
              >
                {dict.keywords.matchPhrase}
              </button>
            </div>
          )}

          <select
            value={ratingFilter}
            onChange={(e) => setRatingFilter(e.target.value as 'all' | FrequencyRating)}
            aria-label={dict.keywords.colRating}
            className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-[var(--surface-card)] border border-[var(--border-hairline)] focus:outline-none"
          >
            <option value="all">{dict.keywords.allRatings}</option>
            <option value="very_frequent">{dict.ratings.very_frequent}</option>
            <option value="frequent">{dict.ratings.frequent}</option>
            <option value="rare">{dict.ratings.rare}</option>
          </select>
        </div>
      </div>

      {viewTab === 'clusters' && data ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {data.clusters.map((cluster) => (
            <div key={cluster.name} className="bento-card p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-base font-semibold tracking-tight">{cluster.name}</span>
                <KdPill kd={cluster.avgKd} />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-semibold tabular-nums">{formatNumber(cluster.totalVolume)}</span>
                <span className="text-xs text-[var(--text-tertiary)]">
                  {cluster.keywordCount} keywords
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {cluster.sampleKeywords.map((sk) => (
                  <span
                    key={sk}
                    className="px-2.5 py-1 rounded-full text-[11px] bg-[var(--surface-subtle)] text-[var(--text-secondary)]"
                  >
                    {sk}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Side-by-side Matching Keywords + Questions Panel */
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left: Matching Keywords Table */}
          <div className="xl:col-span-8 bento-card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold tracking-tight">{dict.keywords.matchingTerms}</h2>
              <span className="text-xs text-[var(--text-tertiary)] tabular-nums">
                {filteredKeywords.length} results
              </span>
            </div>

            {loading ? (
              <div className="h-64 rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
            ) : (
              <div tabIndex={0} role="region" aria-label={dict.keywords.matchingTerms} className="table-wrapper">
                <table className="text-sm">
                  <thead>
                    <tr className="text-left text-[11px] uppercase tracking-wider text-[var(--text-tertiary)] border-b border-[var(--border-hairline)]">
                      <th className="py-2.5 pr-4 font-medium">{dict.keywords.colKeyword}</th>
                      <th className="py-2.5 px-3 font-medium text-right">{dict.keywords.colVolume}</th>
                      <th className="py-2.5 px-3 font-medium text-right">{dict.keywords.colTrend}</th>
                      <th className="py-2.5 px-3 font-medium">{dict.keywords.colRating}</th>
                      <th className="py-2.5 px-3 font-medium text-center">{dict.keywords.colKd}</th>
                      <th className="py-2.5 px-3 font-medium text-right">{dict.keywords.colPotential}</th>
                      <th className="py-2.5 pl-3 font-medium text-right">{dict.keywords.colAction}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {filteredKeywords.map((kw) => {
                      const isTracked = trackedSet.has(kw.keyword);
                      return (
                        <tr key={kw.id} className="hover:bg-[var(--surface-subtle)]/60 transition">
                          <td className="py-3 pr-4">
                            <div className="font-medium text-[var(--text-primary)]">{kw.keyword}</div>
                            <div className="flex items-center gap-1.5 mt-1">
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--surface-subtle)] text-[var(--text-secondary)]">
                                {dict.intents[kw.intent]}
                              </span>
                              <span className="text-[10px] text-[var(--text-tertiary)]">{kw.cluster}</span>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right font-semibold tabular-nums">
                            {kw.volume.toLocaleString('en-US')}
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums">
                            <span
                              className={`inline-flex items-center text-xs font-medium ${
                                kw.trendDelta >= 0
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-rose-500'
                              }`}
                            >
                              {kw.trendDelta >= 0 ? (
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              ) : (
                                <ArrowDownRight className="w-3.5 h-3.5" />
                              )}
                              {Math.abs(kw.trendDelta)}%
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <RatingBadge rating={kw.rating} label={dict.ratings[kw.rating]} />
                          </td>
                          <td className="py-3 px-3 text-center">
                            <KdPill kd={kw.kd} />
                          </td>
                          <td className="py-3 px-3 text-right text-xs text-[var(--text-secondary)] tabular-nums">
                            {formatNumber(kw.trafficPotential)}
                          </td>
                          <td className="py-3 pl-3 text-right">
                            <button
                              type="button"
                              disabled={isTracked}
                              onClick={() => handleTrack(kw.keyword)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition ${
                                isTracked
                                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                  : 'bg-[var(--accent-soft)] text-[var(--accent-text)] hover:opacity-85'
                              }`}
                            >
                              {isTracked ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                              {isTracked ? dict.keywords.tracked : dict.keywords.trackKeyword}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {filteredKeywords.length === 0 && (
                  <p className="text-sm text-center text-[var(--text-tertiary)] py-8">{dict.common.noResults}</p>
                )}
              </div>
            )}
          </div>

          {/* Right: Related Questions Panel */}
          <div className="xl:col-span-4 bento-card p-5">
            <div className="flex items-start justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-semibold tracking-tight flex items-center gap-1.5">
                  <HelpCircle className="w-4 h-4 text-[#0071e3]" />
                  {dict.keywords.questionsTitle}
                </h2>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">{dict.keywords.questionsSubtitle}</p>
              </div>
            </div>

            {loading ? (
              <div className="h-64 rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
            ) : (
              <div className="flex flex-col gap-3">
                {filteredQuestions.map((q) => (
                  <div
                    key={q.id}
                    className="p-3.5 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] flex flex-col gap-2"
                  >
                    <div className="text-sm font-medium leading-snug">{q.question}</div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <RatingBadge rating={q.rating} label={dict.ratings[q.rating]} />
                        <KdPill kd={q.kd} />
                      </div>
                      <span className="text-xs font-semibold tabular-nums text-[var(--text-primary)]">
                        {q.volume.toLocaleString('en-US')}x
                      </span>
                    </div>
                    {q.featuredSnippet && (
                      <div className="text-[10px] font-medium text-violet-600 dark:text-violet-400 flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        {dict.keywords.featuredSnippet}
                      </div>
                    )}
                  </div>
                ))}
                {filteredQuestions.length === 0 && (
                  <p className="text-sm text-center text-[var(--text-tertiary)] py-6">{dict.common.noResults}</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function KeywordsPage() {
  return (
    <AppShell>
      <KeywordsContent />
    </AppShell>
  );
}
