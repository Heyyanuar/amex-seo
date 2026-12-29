'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  Plus,
  Trash2,
  Download,
  Monitor,
  Smartphone,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  X,
  Link2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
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

  // Live Competitor Benchmark state (real HTML crawler comparisons, zero mock data)
  const [compInput, setCompInput] = useState('');
  const [compBusy, setCompBusy] = useState(false);
  const [compError, setCompError] = useState<string | null>(null);
  const [compRows, setCompRows] = useState<
    {
      domain: string;
      isSelf: boolean;
      healthScore: number;
      ttfbMs: number;
      htmlSizeKb: number;
      issuesCount: number;
      hasSchema: boolean;
      h1Count: number;
    }[]
  >([]);

  const compStorageKey = `amex_seo_competitors_${activeProject?.domain || 'default'}`;

  const scanDomainRow = useCallback(async (rawDomain: string, isSelf: boolean) => {
    const clean = rawDomain.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '').toLowerCase();
    let json: Record<string, unknown> = {};
    for (let attempt = 0; attempt < 2; attempt++) {
      const res = await fetch('/api/audit-live', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: `https://${clean}`, withPageSpeed: false }),
      });
      json = (await res.json()) as Record<string, unknown>;
      if (!res.ok) {
        if (attempt === 1) {
          throw new Error(String(json?.error || `Gagal memindai ${clean}`));
        }
        continue;
      }
      if (Number(json.htmlSizeKb || 0) > 0) break;
    }
    const signals = (json.signals || {}) as { hasSchema?: boolean; h1Count?: number };
    return {
      domain: clean,
      isSelf,
      healthScore: Number(json.healthScore || 0),
      ttfbMs: Number(json.ttfbMs || 0),
      htmlSizeKb: Number(json.htmlSizeKb || 0),
      issuesCount: Array.isArray(json.issues) ? json.issues.length : 0,
      hasSchema: Boolean(signals.hasSchema),
      h1Count: Number(signals.h1Count || 0),
    };
  }, []);

  const handleRescanRow = async (domain: string, isSelf: boolean) => {
    setCompBusy(true);
    setCompError(null);
    try {
      const fresh = await scanDomainRow(domain, isSelf);
      setCompRows((prev) => {
        const next = prev
          .map((r) => (r.domain === domain ? fresh : r))
          .sort((a, b) => b.healthScore - a.healthScore);
        try {
          localStorage.setItem(compStorageKey, JSON.stringify(next));
        } catch {}
        return next;
      });
      showToast(lang === 'id' ? `Scan ulang ${domain} selesai!` : `Rescanned ${domain}!`);
    } catch (err) {
      setCompError(err instanceof Error ? err.message : `Gagal memindai ${domain}`);
    } finally {
      setCompBusy(false);
    }
  };

  // Hydrate saved competitor list when active project changes
  useEffect(() => {
    if (typeof window === 'undefined' || !activeProject?.domain) return;
    try {
      const saved = localStorage.getItem(compStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setCompRows(parsed);
      } else {
        setCompRows([]);
      }
    } catch {
      setCompRows([]);
    }
  }, [compStorageKey, activeProject?.domain]);

  const handleAddCompetitor = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = compInput.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '').toLowerCase();
    if (!clean || !clean.includes('.')) {
      setCompError(lang === 'id' ? 'Masukkan domain valid, mis. kompetitor.com' : 'Enter a valid domain.');
      return;
    }
    setCompBusy(true);
    setCompError(null);
    try {
      const tasks: Promise<{
        domain: string;
        isSelf: boolean;
        healthScore: number;
        ttfbMs: number;
        htmlSizeKb: number;
        issuesCount: number;
        hasSchema: boolean;
        h1Count: number;
      }>[] = [scanDomainRow(clean, false)];

      const selfDomain = activeProject?.domain?.toLowerCase();
      const hasSelf = selfDomain && compRows.some((r) => r.domain === selfDomain);
      if (selfDomain && !hasSelf) {
        tasks.unshift(scanDomainRow(selfDomain, true));
      }

      const fresh = await Promise.all(tasks);
      setCompRows((prev) => {
        const map = new Map(prev.map((r) => [r.domain, r]));
        for (const row of fresh) map.set(row.domain, row);
        const next = Array.from(map.values()).sort((a, b) => b.healthScore - a.healthScore);
        try {
          localStorage.setItem(compStorageKey, JSON.stringify(next));
        } catch {}
        return next;
      });
      setCompInput('');
      showToast(lang === 'id' ? `Kompetitor ${clean} berhasil dibandingkan!` : `Compared ${clean} live!`);
    } catch (err) {
      setCompError(err instanceof Error ? err.message : 'Gagal memindai domain.');
    } finally {
      setCompBusy(false);
    }
  };

  const handleRemoveCompetitor = (domain: string) => {
    setCompRows((prev) => {
      const next = prev.filter((r) => r.domain !== domain);
      try {
        localStorage.setItem(compStorageKey, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const projectId = activeProject?.id || 'default';

  // Compute real Position Distribution & KPIs from connected Google Search Console queries
  const gscQueries = gsc?.connected && Array.isArray(gsc.queries) ? gsc.queries : [];
  const realDistribution = [
    { bucket: '#1–3', count: gscQueries.filter((q) => q.position >= 1 && q.position <= 3.9).length, color: '#0071e3' },
    { bucket: '#4–10', count: gscQueries.filter((q) => q.position >= 4 && q.position <= 10.9).length, color: '#34c759' },
    { bucket: '#11–20', count: gscQueries.filter((q) => q.position >= 11 && q.position <= 20.9).length, color: '#ff9f0a' },
    { bucket: '#21–50', count: gscQueries.filter((q) => q.position >= 21 && q.position <= 50.9).length, color: '#af52de' },
    { bucket: '#51–100', count: gscQueries.filter((q) => q.position >= 51).length, color: '#8e8e93' },
  ];
  const distributionData = gscQueries.length > 0 ? realDistribution : data?.distribution || [];
  const gscQueryMap = new Map(gscQueries.map((q) => [q.keyword.toLowerCase(), q]));
  const avgPosDisplay =
    gsc?.connected && gsc.summary ? `#${gsc.summary.position}` : data && data.summary.avgPosition > 0 ? `#${data.summary.avgPosition}` : '—';
  const clicksDisplay =
    gsc?.connected && gsc.summary ? formatNumber(gsc.summary.clicks) : data && data.summary.trafficEst > 0 ? formatNumber(data.summary.trafficEst) : '0';
  const impressionsDisplay =
    gsc?.connected && gsc.summary ? formatNumber(gsc.summary.impressions) : '—';
  const ctrDisplay =
    gsc?.connected && gsc.summary ? `${gsc.summary.ctr}%` : '—';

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

      {/* KPI Strip (powered by real Google Search Console when connected) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bento-card p-5">
          <div className="text-xs text-[var(--text-secondary)] mb-1">{dict.rankTracker.avgPosition}</div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-semibold tabular-nums">{avgPosDisplay}</span>
            {gsc?.connected && (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                GSC
              </span>
            )}
          </div>
        </div>
        <div className="bento-card p-5">
          <div className="text-xs text-[var(--text-secondary)] mb-1">
            {gsc?.connected ? (lang === 'id' ? 'CTR Rata-rata' : 'Avg CTR') : dict.rankTracker.shareOfVoice}
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-semibold tabular-nums">{ctrDisplay}</span>
          </div>
        </div>
        <div className="bento-card p-5">
          <div className="text-xs text-[var(--text-secondary)] mb-1">
            {gsc?.connected ? (lang === 'id' ? 'Klik Organik (28h)' : 'Organic Clicks (28d)') : dict.rankTracker.estTraffic}
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-semibold tabular-nums">{clicksDisplay}</span>
          </div>
        </div>
        <div className="bento-card p-5">
          <div className="text-xs text-[var(--text-secondary)] mb-1">
            {gsc?.connected ? (lang === 'id' ? 'Total Impresi (28h)' : 'Total Impressions') : dict.rankTracker.cannibalization}
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-semibold tabular-nums">{impressionsDisplay}</span>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bento-card p-5 sm:p-6">
          <h2 className="text-base font-semibold tracking-tight mb-4">{dict.rankTracker.distributionTitle}</h2>
          <div className="h-[220px] w-full">
            {distributionData.length > 0 && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={distributionData} margin={{ top: 5, right: 8, left: -24, bottom: 0 }}>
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
                    {distributionData.map((entry) => (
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
          {gscQueries.length > 0 ? (
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={gscQueries.slice(0, 8).map((q) => ({
                    name: q.keyword.length > 14 ? `${q.keyword.slice(0, 14)}…` : q.keyword,
                    impressions: q.impressions,
                    clicks: q.clicks,
                  }))}
                  margin={{ top: 5, right: 12, left: -20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(142,142,147,0.18)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#8e8e93' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#8e8e93' }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '14px',
                      border: '1px solid rgba(142,142,147,0.2)',
                      background: 'var(--surface-elevated)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="impressions" name="Impresi" fill="#5e5ce6" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="clicks" name="Klik" fill="#0071e3" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-[220px] rounded-2xl bg-[var(--surface-subtle)] flex items-center justify-center text-xs text-[var(--text-tertiary)] text-center px-4">
              {lang === 'id'
                ? 'Hubungkan Google Search Console di atas untuk menampilkan grafik performa keyword asli.'
                : 'Connect Google Search Console above to view real keyword performance charts.'}
            </div>
          )}
        </div>
      </div>

      {/* Live Competitor Benchmark Table */}
      <div className="bento-card p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold tracking-tight">{dict.rankTracker.competitorsTitle}</h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              {lang === 'id'
                ? 'Bandingkan skor SEO, kecepatan TTFB, ukuran HTML, dan kesiapan Schema domain Anda vs kompetitor secara langsung.'
                : 'Compare live SEO Health Score, TTFB speed, HTML size, and Schema readiness against competitors.'}
            </p>
          </div>
          <form onSubmit={handleAddCompetitor} className="flex items-center gap-2 w-full sm:w-auto">
            <input
              type="text"
              value={compInput}
              onChange={(e) => setCompInput(e.target.value)}
              placeholder={lang === 'id' ? 'kompetitor.id' : 'competitor.com'}
              className="flex-1 sm:w-[200px] px-3.5 py-2 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-xs focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
            />
            <button
              type="submit"
              disabled={compBusy}
              className="px-4 py-2 rounded-full text-xs font-medium bg-[#0071e3] hover:bg-[#0077ed] text-white inline-flex items-center gap-1.5 transition disabled:opacity-60 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              {compBusy ? (lang === 'id' ? 'Memindai...' : 'Scanning...') : lang === 'id' ? 'Bandingkan' : 'Compare'}
            </button>
          </form>
        </div>
        {compError && <p className="text-xs text-rose-500 font-medium">{compError}</p>}

        <div className="table-wrapper">
          <table className="text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wider text-[var(--text-tertiary)] border-b border-[var(--border-hairline)]">
                <th className="py-2.5 pr-4 font-medium">Domain</th>
                <th className="py-2.5 px-3 font-medium text-right">Health Score</th>
                <th className="py-2.5 px-3 font-medium text-right">TTFB</th>
                <th className="py-2.5 px-3 font-medium text-right">HTML Size</th>
                <th className="py-2.5 px-3 font-medium text-right">Temuan SEO</th>
                <th className="py-2.5 px-3 font-medium text-center">Schema GEO</th>
                <th className="py-2.5 pl-3 font-medium text-right" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {compRows.map((c) => (
                <tr key={c.domain} className={c.isSelf ? 'bg-[var(--accent-soft)]/50' : 'hover:bg-[var(--surface-subtle)]/50'}>
                  <td className="py-3 pr-4 font-medium">
                    {c.domain}
                    {c.isSelf && (
                      <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#0071e3] text-white">
                        {dict.rankTracker.you}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right font-semibold tabular-nums">{c.healthScore}%</td>
                  <td className="py-3 px-3 text-right tabular-nums">{c.ttfbMs} ms</td>
                  <td className="py-3 px-3 text-right tabular-nums">{c.htmlSizeKb} KB</td>
                  <td className="py-3 px-3 text-right tabular-nums">{c.issuesCount}</td>
                  <td className="py-3 px-3 text-center">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        c.hasSchema
                          ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                          : 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {c.hasSchema ? 'Ada' : 'Belum'}
                    </span>
                  </td>
                  <td className="py-3 pl-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      disabled={compBusy}
                      onClick={() => handleRescanRow(c.domain, c.isSelf)}
                      title={lang === 'id' ? 'Scan ulang domain ini' : 'Rescan this domain'}
                      aria-label={lang === 'id' ? 'Scan ulang' : 'Rescan'}
                      className="p-1.5 rounded-lg text-[var(--text-tertiary)] hover:text-[#0071e3] hover:bg-[#0071e3]/10 transition mr-1 disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${compBusy ? 'animate-spin' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveCompetitor(c.domain)}
                      aria-label={dict.common.delete}
                      className="p-1.5 rounded-lg text-[var(--text-tertiary)] hover:text-rose-500 hover:bg-rose-500/10 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {compRows.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-xs text-[var(--text-tertiary)]">
                    {lang === 'id'
                      ? `Belum ada kompetitor ditambahkan. Masukkan domain kompetitor untuk dibandingkan dengan ${activeProject?.domain || 'website Anda'} (mis. kompetitor.com) lalu klik Bandingkan.`
                      : `No competitors yet. Enter a competitor domain to compare against ${activeProject?.domain || 'your website'} (e.g. competitor.com) and click Compare.`}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Actionable Competitor Gap Analysis */}
        {(() => {
          const selfRow = compRows.find((r) => r.isSelf);
          const others = compRows.filter((r) => !r.isSelf);
          if (!selfRow || others.length === 0) return null;

          const best = [...others].sort((a, b) =>
            b.healthScore !== a.healthScore ? b.healthScore - a.healthScore : a.ttfbMs - b.ttfbMs
          )[0];

          const gaps: { severity: 'high' | 'medium' | 'good'; title: string; action: string }[] = [];

          if (best.healthScore > selfRow.healthScore) {
            gaps.push({
              severity: 'high',
              title:
                lang === 'id'
                  ? `Health Score Anda tertinggal ${best.healthScore - selfRow.healthScore} poin dari ${best.domain}`
                  : `Your Health Score is ${best.healthScore - selfRow.healthScore} pts behind ${best.domain}`,
              action:
                lang === 'id'
                  ? `Skor Anda ${selfRow.healthScore}% vs ${best.healthScore}%. Buka Site Audit untuk memperbaiki temuan prioritas tertinggi.`
                  : `Your score is ${selfRow.healthScore}% vs ${best.healthScore}%. Open Site Audit to resolve top issues.`,
            });
          } else {
            gaps.push({
              severity: 'good',
              title:
                lang === 'id'
                  ? `Health Score Anda unggul / setara dengan ${best.domain}`
                  : `Your Health Score beats or matches ${best.domain}`,
              action:
                lang === 'id'
                  ? `Pertahankan skor ${selfRow.healthScore}% dan fokus tambah konten serta otoritas GEO.`
                  : `Maintain your ${selfRow.healthScore}% score and focus on content & GEO authority.`,
            });
          }

          if (best.hasSchema && !selfRow.hasSchema) {
            gaps.push({
              severity: 'high',
              title:
                lang === 'id'
                  ? `${best.domain} sudah memakai Schema GEO, website Anda belum`
                  : `${best.domain} has GEO Schema markup, yours does not`,
              action:
                lang === 'id'
                  ? 'Tambahkan JSON-LD (Organization, SoftwareApplication/Product, & FAQPage) agar lebih mudah dikutip Google & AI Search.'
                  : 'Add JSON-LD (Organization, Product, & FAQPage) to improve AI Search citations.',
            });
          } else if (selfRow.hasSchema && !best.hasSchema) {
            gaps.push({
              severity: 'good',
              title:
                lang === 'id'
                  ? `Keunggulan: Anda sudah punya Schema GEO, ${best.domain} belum`
                  : `Advantage: You have GEO Schema while ${best.domain} does not`,
              action:
                lang === 'id'
                  ? 'Perkuat keunggulan ini dengan memperkaya FAQPage & file /llms.txt.'
                  : 'Double down with FAQPage schema and a clear /llms.txt file.',
            });
          }

          if (selfRow.ttfbMs - best.ttfbMs >= 100) {
            gaps.push({
              severity: 'medium',
              title:
                lang === 'id'
                  ? `Respon server (TTFB) Anda ${selfRow.ttfbMs - best.ttfbMs} ms lebih lambat dari ${best.domain}`
                  : `Your server TTFB is ${selfRow.ttfbMs - best.ttfbMs} ms slower than ${best.domain}`,
              action:
                lang === 'id'
                  ? `TTFB Anda ${selfRow.ttfbMs} ms vs ${best.ttfbMs} ms. Aktifkan cache edge CDN (Cloudflare) atau optimalkan query backend.`
                  : `Yours: ${selfRow.ttfbMs} ms vs ${best.ttfbMs} ms. Enable CDN edge caching or optimize backend queries.`,
            });
          }

          if (selfRow.htmlSizeKb - best.htmlSizeKb >= 40) {
            gaps.push({
              severity: 'medium',
              title:
                lang === 'id'
                  ? `Ukuran HTML Anda ${(selfRow.htmlSizeKb - best.htmlSizeKb).toFixed(1)} KB lebih berat`
                  : `Your HTML payload is ${(selfRow.htmlSizeKb - best.htmlSizeKb).toFixed(1)} KB heavier`,
              action:
                lang === 'id'
                  ? `HTML Anda ${selfRow.htmlSizeKb} KB vs ${best.htmlSizeKb} KB (${best.domain}). Pangkas inline script/CSS yang tidak perlu agar cepat di HP.`
                  : `Yours: ${selfRow.htmlSizeKb} KB vs ${best.htmlSizeKb} KB. Trim unused inline scripts/CSS for faster mobile loads.`,
            });
          }

          if (selfRow.issuesCount > best.issuesCount) {
            gaps.push({
              severity: 'medium',
              title:
                lang === 'id'
                  ? `Anda memiliki ${selfRow.issuesCount - best.issuesCount} temuan SEO lebih banyak`
                  : `You have ${selfRow.issuesCount - best.issuesCount} more SEO issues`,
              action:
                lang === 'id'
                  ? `Terdapat ${selfRow.issuesCount} temuan di ${selfRow.domain} vs ${best.issuesCount} di ${best.domain}.`
                  : `${selfRow.issuesCount} issues on ${selfRow.domain} vs ${best.issuesCount} on ${best.domain}.`,
            });
          }

          if (selfRow.h1Count === 0 || selfRow.h1Count > 1) {
            gaps.push({
              severity: 'medium',
              title:
                lang === 'id'
                  ? `Struktur H1 kurang ideal (terdeteksi ${selfRow.h1Count} tag H1)`
                  : `H1 structure needs attention (${selfRow.h1Count} H1 tags detected)`,
              action:
                lang === 'id'
                  ? 'Gunakan tepat 1 tag H1 utama di halaman agar topik utama mudah dipahami Google & AI.'
                  : 'Use exactly 1 primary H1 tag so Google & AI understand your main topic.',
            });
          }

          return (
            <div className="pt-4 border-t border-[var(--border-hairline)] flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold tracking-tight">
                    {lang === 'id'
                      ? `Perbedaan & Apa yang Harus Dilakukan (vs ${best.domain})`
                      : `Gaps & Action Plan (vs ${best.domain})`}
                  </h3>
                  <p className="text-[11px] text-[var(--text-tertiary)]">
                    {lang === 'id'
                      ? 'Rekomendasi otomatis berdasarkan hasil scan live terbaru.'
                      : 'Automatic recommendations based on latest live scan results.'}
                  </p>
                </div>
                <Link
                  href="/site-audit"
                  className="text-xs font-medium text-[#0071e3] hover:underline whitespace-nowrap"
                >
                  {lang === 'id' ? 'Perbaiki di Site Audit →' : 'Fix in Site Audit →'}
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {gaps.map((g) => (
                  <div
                    key={g.title}
                    className={`p-3.5 rounded-2xl border text-xs flex items-start gap-2.5 ${
                      g.severity === 'high'
                        ? 'bg-rose-500/8 border-rose-500/20'
                        : g.severity === 'good'
                        ? 'bg-emerald-500/8 border-emerald-500/20'
                        : 'bg-amber-500/8 border-amber-500/20'
                    }`}
                  >
                    {g.severity === 'good' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          g.severity === 'high' ? 'text-rose-500' : 'text-amber-500'
                        }`}
                      />
                    )}
                    <div>
                      <div className="font-semibold text-[var(--text-primary)]">{g.title}</div>
                      <p className="text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                        {g.action}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}
      </div>

      {/* Quick Win Keyword Suggestions from Google Search Console */}
      {gscQueries.length > 0 && (() => {
        const trackedLower = new Set((data?.keywords || []).map((k) => k.keyword.toLowerCase()));
        const quickWins = gscQueries
          .filter((q) => q.position >= 4 && q.position <= 20 && !trackedLower.has(q.keyword.toLowerCase()))
          .sort((a, b) => b.impressions - a.impressions)
          .slice(0, 3);
        const fallback =
          quickWins.length > 0
            ? quickWins
            : gscQueries
                .filter((q) => !trackedLower.has(q.keyword.toLowerCase()))
                .sort((a, b) => b.impressions - a.impressions)
                .slice(0, 3);
        if (fallback.length === 0) return null;

        const handleQuickTrack = async (kw: string) => {
          const res = await fetch('/api/rank-tracker', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ projectId, keyword: kw, targetUrl: '/' }),
          });
          const json = await res.json();
          if (json.data) setData(json.data);
          showToast(lang === 'id' ? `"${kw}" ditambahkan ke daftar pantau!` : `"${kw}" added to tracker!`);
        };

        return (
          <div className="bento-card p-5 sm:p-6 flex flex-col gap-3 border border-emerald-500/20">
            <div>
              <h2 className="text-sm sm:text-base font-semibold tracking-tight flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-500" />
                {lang === 'id'
                  ? 'Saran Keyword Quick Win (dari Google Search Console)'
                  : 'Quick Win Keyword Suggestions (from GSC)'}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                {lang === 'id'
                  ? 'Keyword asli website Anda yang sudah mendapat impresi — dorong konten & internal link untuk menaikkan klik.'
                  : 'Real queries already getting impressions — optimize content & internal links to boost clicks.'}
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {fallback.map((q) => (
                <div
                  key={q.keyword}
                  className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold leading-snug">{q.keyword}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--accent-soft)] text-[var(--accent-text)] tabular-nums shrink-0">
                        #{q.position}
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--text-tertiary)] mt-1 tabular-nums">
                      {q.impressions} impresi • {q.clicks} klik • CTR {q.ctr}%
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] mt-1.5 leading-relaxed">
                      {q.position >= 4 && q.position <= 20
                        ? lang === 'id'
                          ? 'Dekat Top 3! Tambahkan subjudul/FAQ untuk keyword ini.'
                          : 'Close to Top 3! Add a dedicated section or FAQ.'
                        : lang === 'id'
                        ? 'Sering tampil di Google — layak dipantau rutin.'
                        : 'High visibility in Google — worth tracking closely.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleQuickTrack(q.keyword)}
                    className="w-full py-1.5 rounded-full text-xs font-medium bg-[#0071e3] hover:bg-[#0077ed] text-white inline-flex items-center justify-center gap-1 transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {lang === 'id' ? 'Pantau Keyword Ini' : 'Track Keyword'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Cannibalization & Content Decay Detector (Real GSC Signals) */}
      {gsc?.connected && (() => {
        const gscPages = Array.isArray(gsc.pages) ? gsc.pages : [];
        const decayItems = gscPages
          .filter((p) => p.impressions >= 10 && (p.ctr < 2 || p.position >= 11))
          .sort((a, b) => b.impressions - a.impressions)
          .slice(0, 4);

        // Detect overlapping keyword roots (2+ keywords sharing the same 2-word stem)
        const allTerms = Array.from(
          new Set([
            ...(data?.keywords || []).map((k) => k.keyword.toLowerCase()),
            ...gscQueries.map((q) => q.keyword.toLowerCase()),
          ])
        );
        const rootMap = new Map<string, string[]>();
        for (const term of allTerms) {
          const words = term.split(/\s+/).filter((w) => w.length >= 3);
          if (words.length >= 2) {
            const stem = `${words[0]} ${words[1]}`;
            const list = rootMap.get(stem) || [];
            list.push(term);
            rootMap.set(stem, list);
          }
        }
        const overlaps = Array.from(rootMap.entries())
          .filter(([, list]) => list.length >= 2)
          .slice(0, 4);

        if (decayItems.length === 0 && overlaps.length === 0) return null;

        return (
          <div className="bento-card p-5 sm:p-6 flex flex-col gap-4">
            <div>
              <h2 className="text-base font-semibold tracking-tight flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-500" />
                {lang === 'id'
                  ? 'Detektor Cannibalization & Content Decay'
                  : 'Cannibalization & Content Decay Detector'}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                {lang === 'id'
                  ? 'Analisis otomatis halaman yang mulai kehilangan klik (impresi tinggi, CTR rendah) & keyword yang berpotensi saling berebut peringkat.'
                  : 'Detects pages with high impressions but low CTR and overlapping keyword targets.'}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Content Decay / Low CTR Pages */}
              <div className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] flex flex-col gap-2.5">
                <div className="text-xs font-semibold">
                  {lang === 'id' ? 'Halaman Perlu Penyegaran (CTR Rendah)' : 'Pages Needing Refresh (Low CTR)'}
                </div>
                {decayItems.length === 0 ? (
                  <p className="text-xs text-[var(--text-tertiary)]">
                    {lang === 'id' ? 'Belum ada halaman dengan CTR rendah terdeteksi.' : 'No low-CTR pages detected.'}
                  </p>
                ) : (
                  decayItems.map((p) => (
                    <div key={p.url} className="text-xs flex items-start justify-between gap-2 pb-2 border-b border-[var(--border-hairline)] last:border-0 last:pb-0">
                      <div className="min-w-0">
                        <div className="font-mono text-[11px] truncate text-[var(--text-primary)]">
                          {p.url.replace(/^https?:\/\/[^/]+/, '') || '/'}
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)] mt-0.5 tabular-nums">
                          {p.impressions} impresi • CTR {p.ctr}% • #{p.position}
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400 shrink-0">
                        {lang === 'id' ? 'Perbarui Title' : 'Refresh'}
                      </span>
                    </div>
                  ))
                )}
              </div>

              {/* Keyword Overlap / Cannibalization Risk */}
              <div className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] flex flex-col gap-2.5">
                <div className="text-xs font-semibold">
                  {lang === 'id' ? 'Potensi Cannibalization Keyword' : 'Keyword Cannibalization Risk'}
                </div>
                {overlaps.length === 0 ? (
                  <p className="text-xs text-[var(--text-tertiary)]">
                    {lang === 'id' ? 'Tidak ditemukan irisan keyword berlebih.' : 'No overlapping keyword clusters found.'}
                  </p>
                ) : (
                  overlaps.map(([stem, list]) => (
                    <div key={stem} className="text-xs pb-2 border-b border-[var(--border-hairline)] last:border-0 last:pb-0">
                      <div className="font-semibold text-[var(--text-primary)]">
                        Topik: &ldquo;{stem}&rdquo; ({list.length} variasi)
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                        {list.slice(0, 3).join(', ')}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        );
      })()}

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
                  const gscMatch = gscQueryMap.get(kw.keyword.toLowerCase());
                  const pos = gscMatch ? gscMatch.position : device === 'desktop' ? kw.positionDesktop : kw.positionMobile;
                  const prev = device === 'desktop' ? kw.previousDesktop : kw.previousMobile;
                  const delta = gscMatch ? 0 : prev - pos;
                  return (
                    <tr key={kw.id} className="hover:bg-[var(--surface-subtle)]/50 transition">
                      <td className="py-3 pr-4">
                        <div className="font-medium flex items-center gap-2">
                          <span>{kw.keyword}</span>
                          {gscMatch && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                              GSC
                            </span>
                          )}
                          {kw.cannibalized && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-500/15 text-amber-600 dark:text-amber-400">
                              {dict.rankTracker.cannibalizedBadge}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="px-2.5 py-1 rounded-full bg-[var(--surface-subtle)] font-semibold text-xs tabular-nums">
                          {pos > 0 ? `#${pos}` : '—'}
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
                {(data?.keywords || []).length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-xs text-[var(--text-tertiary)]">
                      {lang === 'id'
                        ? 'Belum ada keyword yang dilacak. Klik "+ Tambah Keyword" di kanan atas untuk mulai memantau.'
                        : 'No tracked keywords yet. Click "+ Add Keyword" to start monitoring.'}
                    </td>
                  </tr>
                )}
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
                  placeholder={lang === 'id' ? 'Contoh: kata kunci target Anda' : 'e.g. your target keyword'}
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
