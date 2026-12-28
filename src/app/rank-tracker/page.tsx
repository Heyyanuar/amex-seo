'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
} from 'recharts';
import {
  Plus,
  Trash2,
  Download,
  Monitor,
  Smartphone,
  ArrowUpRight,
  ArrowDownRight,
  AlertTriangle,
  Sparkles,
  X,
  Link2,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useApp } from '@/components/AppProvider';
import { exportToCsv, formatNumber } from '@/lib/export';
import type { RankTrackerResponse } from '@/lib/types';

interface GscDataResponse {
  connected: boolean;
  siteUrl?: string | null;
  range?: string;
  summary?: { clicks: number; impressions: number; ctr: number; position: number } | null;
  queries?: { keyword: string; clicks: number; impressions: number; ctr: number; position: number }[];
  pages?: { url: string; clicks: number; impressions: number; ctr: number; position: number }[];
}

function RankTrackerContent() {
  const { dict, lang, user, activeProject, showToast } = useApp();
  const [data, setData] = useState<RankTrackerResponse | null>(null);
  const [gsc, setGsc] = useState<GscDataResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [modalOpen, setModalOpen] = useState(false);
  const [newKw, setNewKw] = useState('');
  const [newUrl, setNewUrl] = useState('/');

  const projectId = activeProject?.id || 'default';

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/rank-tracker?projectId=${projectId}`);
      const json = (await res.json()) as RankTrackerResponse;
      setData(json);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!user?.email) return;
    const domainParam = activeProject?.domain ? `&domain=${encodeURIComponent(activeProject.domain)}` : '';
    fetch(`/api/gsc/data?email=${encodeURIComponent(user.email)}${domainParam}`)
      .then((r) => r.json())
      .then((json: GscDataResponse) => setGsc(json))
      .catch(() => {});
  }, [user?.email, activeProject?.domain]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKw.trim()) return;
    const res = await fetch('/api/rank-tracker', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId, keyword: newKw, targetUrl: newUrl }),
    });
    const json = await res.json();
    if (json.data) setData(json.data);
    setNewKw('');
    setNewUrl('/');
    setModalOpen(false);
    showToast(lang === 'id' ? 'Keyword berhasil ditambahkan!' : 'Keyword added to tracker!');
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/rank-tracker?projectId=${projectId}&id=${id}`, {
      method: 'DELETE',
    });
    const json = await res.json();
    if (json.data) setData(json.data);
    showToast(lang === 'id' ? 'Keyword dihapus' : 'Keyword removed');
  };

  const handleExport = () => {
    if (!data) return;
    exportToCsv(
      `amex-seo-rank-tracker-${activeProject?.domain || 'project'}.csv`,
      ['Keyword', 'Position Desktop', 'Position Mobile', 'Volume', 'Est Traffic', 'URL', 'Cannibalized'],
      data.keywords.map((k) => [
        k.keyword,
        k.positionDesktop,
        k.positionMobile,
        k.volume,
        k.trafficEst,
        k.rankingUrl,
        k.cannibalized ? 'Yes' : 'No',
      ])
    );
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">{dict.rankTracker.title}</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">{dict.rankTracker.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={() => setDevice('desktop')}
              className={`px-3 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition ${
                device === 'desktop' ? 'bg-[var(--surface-elevated)] shadow-sm' : 'text-[var(--text-secondary)]'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              {dict.common.desktop}
            </button>
            <button
              type="button"
              onClick={() => setDevice('mobile')}
              className={`px-3 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition ${
                device === 'mobile' ? 'bg-[var(--surface-elevated)] shadow-sm' : 'text-[var(--text-secondary)]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              {dict.common.mobile}
            </button>
          </div>
          <button
            type="button"
            onClick={handleExport}
            className="px-4 py-2 rounded-full text-xs font-medium bg-[var(--surface-card)] border border-[var(--border-hairline)] hover:bg-[var(--surface-subtle)] inline-flex items-center gap-1.5 transition"
          >
            <Download className="w-3.5 h-3.5" />
            {dict.common.exportCsv}
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="px-4 py-2 rounded-full text-xs font-medium bg-[#0071e3] text-white hover:bg-[#0077ed] inline-flex items-center gap-1.5 transition shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            {dict.rankTracker.addKeyword}
          </button>
        </div>
      </div>

      {/* Google Search Console OAuth Card (100% Real Google Data) */}
      <div className="bento-card p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold tracking-tight flex items-center gap-2">
              <Link2 className="w-4 h-4 text-[#0071e3]" />
              Google Search Console
              {gsc?.connected && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                  Connected • {gsc.siteUrl}
                </span>
              )}
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              {gsc?.connected
                ? `${lang === 'id' ? 'Data asli 28 hari terakhir dari Google' : 'Live 28-day data from Google'} (${gsc.range || ''})`
                : lang === 'id'
                ? 'Hubungkan akun Google Search Console untuk menarik klik, impresi, CTR, dan posisi keyword asli.'
                : 'Connect Google Search Console to pull real clicks, impressions, CTR, and keyword positions.'}
            </p>
          </div>
          <a
            href={`/api/gsc/connect?email=${encodeURIComponent(user?.email || '')}`}
            className="px-4 py-2 rounded-full text-xs font-medium bg-[#0071e3] hover:bg-[#0077ed] text-white inline-flex items-center gap-1.5 shadow-sm transition shrink-0"
          >
            <Link2 className="w-3.5 h-3.5" />
            {gsc?.connected
              ? lang === 'id'
                ? 'Hubungkan Ulang GSC'
                : 'Reconnect GSC'
              : lang === 'id'
              ? 'Hubungkan Google Search Console'
              : 'Connect Google Search Console'}
          </a>
        </div>

        {gsc?.connected && gsc.summary && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-2xl bg-[var(--surface-subtle)]">
                <div className="text-[11px] text-[var(--text-tertiary)]">Total Klik (28h)</div>
                <div className="text-2xl font-semibold tabular-nums">{gsc.summary.clicks.toLocaleString()}</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[var(--surface-subtle)]">
                <div className="text-[11px] text-[var(--text-tertiary)]">Total Impresi</div>
                <div className="text-2xl font-semibold tabular-nums">{gsc.summary.impressions.toLocaleString()}</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[var(--surface-subtle)]">
                <div className="text-[11px] text-[var(--text-tertiary)]">CTR Rata-rata</div>
                <div className="text-2xl font-semibold tabular-nums">{gsc.summary.ctr}%</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[var(--surface-subtle)]">
                <div className="text-[11px] text-[var(--text-tertiary)]">Posisi Rata-rata</div>
                <div className="text-2xl font-semibold tabular-nums">#{gsc.summary.position}</div>
              </div>
            </div>

            {gsc.queries && gsc.queries.length > 0 && (
              <div className="table-wrapper">
                <table className="text-sm">
                  <thead>
                    <tr className="text-left text-[11px] uppercase tracking-wider text-[var(--text-tertiary)] border-b border-[var(--border-hairline)]">
                      <th className="py-2 pr-3 font-medium">Keyword (Google Asli)</th>
                      <th className="py-2 px-3 font-medium text-right">Klik</th>
                      <th className="py-2 px-3 font-medium text-right">Impresi</th>
                      <th className="py-2 px-3 font-medium text-right">CTR</th>
                      <th className="py-2 pl-3 font-medium text-right">Posisi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {gsc.queries.slice(0, 15).map((q) => (
                      <tr key={q.keyword}>
                        <td className="py-2.5 pr-3 font-medium">{q.keyword}</td>
                        <td className="py-2.5 px-3 text-right font-semibold tabular-nums">{q.clicks}</td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-[var(--text-secondary)]">
                          {q.impressions}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">{q.ctr}%</td>
                        <td className="py-2.5 pl-3 text-right">
                          <span className="px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-text)] text-xs font-semibold tabular-nums">
                            #{q.position}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bento-card p-5">
          <div className="text-xs text-[var(--text-secondary)] mb-1">{dict.rankTracker.avgPosition}</div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-semibold tabular-nums">
              {data ? `#${data.summary.avgPosition}` : '—'}
            </span>
            {data && (
              <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                +{data.summary.avgPositionDelta}
              </span>
            )}
          </div>
        </div>
        <div className="bento-card p-5">
          <div className="text-xs text-[var(--text-secondary)] mb-1">{dict.rankTracker.shareOfVoice}</div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-semibold tabular-nums">
              {data ? `${data.summary.shareOfVoice}%` : '—'}
            </span>
            {data && (
              <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                +{data.summary.shareOfVoiceDelta}%
              </span>
            )}
          </div>
        </div>
        <div className="bento-card p-5">
          <div className="text-xs text-[var(--text-secondary)] mb-1">{dict.rankTracker.estTraffic}</div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-semibold tabular-nums">
              {data ? formatNumber(data.summary.trafficEst) : '—'}
            </span>
            <span className="text-xs text-[var(--text-tertiary)] tabular-nums">
              ${data ? formatNumber(data.summary.trafficValueUsd) : 0}
            </span>
          </div>
        </div>
        <div className="bento-card p-5">
          <div className="text-xs text-[var(--text-secondary)] mb-1 flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
            {dict.rankTracker.cannibalization}
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-semibold tabular-nums">
              {data ? data.summary.cannibalizedCount : '—'}
            </span>
            <span className="text-xs text-[var(--text-tertiary)]">
              {data ? `${data.summary.aiOverviewCount} AI Overviews` : ''}
            </span>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bento-card p-5 sm:p-6">
          <h2 className="text-base font-semibold tracking-tight mb-4">{dict.rankTracker.distributionTitle}</h2>
          <div className="h-[220px] w-full">
            {data && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.distribution} margin={{ top: 5, right: 8, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(142,142,147,0.18)" vertical={false} />
                  <XAxis dataKey="bucket" tick={{ fontSize: 11, fill: '#8e8e93' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#8e8e93' }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '14px',
                      border: '1px solid rgba(142,142,147,0.2)',
                      background: 'var(--surface-elevated)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" radius={[10, 10, 0, 0]}>
                    {data.distribution.map((entry) => (
                      <Cell key={entry.bucket} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 bento-card p-5 sm:p-6">
          <h2 className="text-base font-semibold tracking-tight mb-4">{dict.rankTracker.historyTitle}</h2>
          <div className="h-[220px] w-full">
            {data && (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.history} margin={{ top: 5, right: 12, left: -20, bottom: 0 }}>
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
                  <Line type="monotone" dataKey="shareOfVoice" name="SoV %" stroke="#0071e3" strokeWidth={2.5} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="avgPosition" name="Avg Pos" stroke="#34c759" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Competitor Table */}
      <div className="bento-card p-5 sm:p-6">
        <h2 className="text-base font-semibold tracking-tight mb-4">{dict.rankTracker.competitorsTitle}</h2>
        <div className="table-wrapper">
          <table className="text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wider text-[var(--text-tertiary)] border-b border-[var(--border-hairline)]">
                <th className="py-2.5 pr-4 font-medium">Domain</th>
                <th className="py-2.5 px-3 font-medium text-right">Share of Voice</th>
                <th className="py-2.5 px-3 font-medium text-right">{dict.rankTracker.avgPosition}</th>
                <th className="py-2.5 px-3 font-medium text-right">Top 3</th>
                <th className="py-2.5 px-3 font-medium text-right">Top 10</th>
                <th className="py-2.5 pl-3 font-medium text-right">{dict.rankTracker.estTraffic}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {(data?.competitors || []).map((c) => (
                <tr key={c.domain} className={c.isSelf ? 'bg-[var(--accent-soft)]/50' : 'hover:bg-[var(--surface-subtle)]/50'}>
                  <td className="py-3 pr-4 font-medium">
                    {c.domain}
                    {c.isSelf && (
                      <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#0071e3] text-white">
                        {dict.rankTracker.you}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right font-semibold tabular-nums">{c.shareOfVoice}%</td>
                  <td className="py-3 px-3 text-right tabular-nums">#{c.avgPosition}</td>
                  <td className="py-3 px-3 text-right tabular-nums">{c.top3Count}</td>
                  <td className="py-3 px-3 text-right tabular-nums">{c.top10Count}</td>
                  <td className="py-3 pl-3 text-right tabular-nums">{formatNumber(c.estimatedTraffic)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Tracked Keywords Table */}
      <div className="bento-card p-5 sm:p-6">
        <h2 className="text-base font-semibold tracking-tight mb-4">{dict.rankTracker.tableTitle}</h2>
        {loading ? (
          <div className="h-48 rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
        ) : (
          <div className="table-wrapper">
            <table className="text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wider text-[var(--text-tertiary)] border-b border-[var(--border-hairline)]">
                  <th className="py-2.5 pr-4 font-medium">{dict.rankTracker.colKeyword}</th>
                  <th className="py-2.5 px-3 font-medium text-center">{dict.rankTracker.colPosition}</th>
                  <th className="py-2.5 px-3 font-medium text-right">{dict.rankTracker.colChange}</th>
                  <th className="py-2.5 px-3 font-medium text-right">{dict.rankTracker.colVolume}</th>
                  <th className="py-2.5 px-3 font-medium text-right">{dict.rankTracker.colTraffic}</th>
                  <th className="py-2.5 px-3 font-medium">{dict.rankTracker.colSerp}</th>
                  <th className="py-2.5 px-3 font-medium">{dict.rankTracker.colUrl}</th>
                  <th className="py-2.5 pl-3 font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {(data?.keywords || []).map((kw) => {
                  const pos = device === 'desktop' ? kw.positionDesktop : kw.positionMobile;
                  const prev = device === 'desktop' ? kw.previousDesktop : kw.previousMobile;
                  const delta = prev - pos;
                  return (
                    <tr key={kw.id} className="hover:bg-[var(--surface-subtle)]/50 transition">
                      <td className="py-3 pr-4">
                        <div className="font-medium flex items-center gap-2">
                          <span>{kw.keyword}</span>
                          {kw.cannibalized && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-500/15 text-amber-600 dark:text-amber-400">
                              {dict.rankTracker.cannibalizedBadge}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="px-2.5 py-1 rounded-full bg-[var(--surface-subtle)] font-semibold text-xs tabular-nums">
                          #{pos}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums">
                        <span
                          className={`inline-flex items-center text-xs font-medium ${
                            delta > 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : delta < 0
                              ? 'text-rose-500'
                              : 'text-[var(--text-tertiary)]'
                          }`}
                        >
                          {delta > 0 ? (
                            <>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                              {delta}
                            </>
                          ) : delta < 0 ? (
                            <>
                              <ArrowDownRight className="w-3.5 h-3.5" />
                              {Math.abs(delta)}
                            </>
                          ) : (
                            '—'
                          )}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums">{formatNumber(kw.volume)}</td>
                      <td className="py-3 px-3 text-right tabular-nums text-[var(--text-secondary)]">
                        {formatNumber(kw.trafficEst)}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex flex-wrap gap-1 max-w-[220px]">
                          {kw.serpFeatures.slice(0, 2).map((f) => (
                            <span
                              key={f}
                              className={`px-2 py-0.5 rounded-full text-[10px] font-medium inline-flex items-center gap-1 ${
                                f === 'AI Overviews'
                                  ? 'bg-violet-500/12 text-violet-600 dark:text-violet-400'
                                  : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)]'
                              }`}
                            >
                              {f === 'AI Overviews' && <Sparkles className="w-2.5 h-2.5" />}
                              {f}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs text-[var(--text-tertiary)] font-mono truncate max-w-[160px]">
                        {kw.rankingUrl}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(kw.id)}
                          aria-label={dict.common.delete}
                          className="p-1.5 rounded-lg text-[var(--text-tertiary)] hover:text-rose-500 hover:bg-rose-500/10 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Keyword Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-md bento-card p-6 bg-[var(--surface-elevated)]">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold tracking-tight">{dict.rankTracker.addKeyword}</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-[var(--surface-subtle)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  {dict.rankTracker.colKeyword}
                </label>
                <input
                  type="text"
                  required
                  value={newKw}
                  onChange={(e) => setNewKw(e.target.value)}
                  placeholder="aplikasi kasir gratis"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-sm focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  {dict.rankTracker.targetUrl}
                </label>
                <input
                  type="text"
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  placeholder="/aplikasi-kasir"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-sm focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
                />
              </div>
              <div className="flex justify-end gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-full text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] transition"
                >
                  {dict.common.cancel}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full text-sm font-medium bg-[#0071e3] text-white hover:bg-[#0077ed] transition"
                >
                  {dict.common.add}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function RankTrackerPage() {
  return (
    <AppShell>
      <RankTrackerContent />
    </AppShell>
  );
}
