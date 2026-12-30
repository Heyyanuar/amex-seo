'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  RefreshCw,
  Download,
  Printer,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  Activity,
  Globe,
  Zap,
  Bot,
  Copy,
  Check,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useApp } from '@/components/AppProvider';
import { exportToCsv } from '@/lib/export';
import type { SiteAuditResponse, SiteIssue } from '@/lib/types';

interface PageSpeedSummary {
  strategy: 'mobile' | 'desktop';
  performanceScore: number | null;
  seoScore: number | null;
  lcpMs: number | null;
  cls: number | null;
  inpMs: number | null;
  fcpMs: number | null;
  opportunities?: { id: string; title: string; displayValue: string; savingsMs: number }[];
  error?: string;
}

interface LiveAuditResult {
  url: string;
  status: number;
  redirected: boolean;
  hasHttps: boolean;
  ttfbMs: number;
  htmlSizeKb: number;
  healthScore: number;
  storedInD1?: boolean;
  pageSpeed?: PageSpeedSummary | null;
  signals: {
    title: string;
    titleLength: number;
    metaDescription: string;
    metaDescriptionLength: number;
    canonical: string;
    h1Count: number;
    imgCount: number;
    missingAltCount: number;
    totalLinks: number;
    hasSchema: boolean;
    hasFaqSchema: boolean;
    hasViewport: boolean;
    robots: string;
  };
  issues: SiteIssue[];
  crawledAt: string;
}

function SiteAuditContent() {
  const { dict, lang, activeProject, refreshProjects, showToast, consumeDailyQuota } = useApp();
  const [data, setData] = useState<SiteAuditResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [recrawling, setRecrawling] = useState(false);
  const [filter, setFilter] = useState<'all' | 'pending' | 'fixed'>('all');
  const [liveUrl, setLiveUrl] = useState('');
  const [scanningLive, setScanningLive] = useState(false);
  const [liveResult, setLiveResult] = useState<LiveAuditResult | null>(null);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [llmsCopied, setLlmsCopied] = useState(false);
  const [copiedFixId, setCopiedFixId] = useState<string | null>(null);

  const copyFixSnippet = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedFixId(id);
      showToast(lang === 'id' ? 'Kode perbaikan disalin!' : 'Fix snippet copied!');
      setTimeout(() => setCopiedFixId((prev) => (prev === id ? null : prev)), 2000);
    } catch {}
  };

  const geoDomain = (() => {
    if (liveResult?.url) {
      try {
        return new URL(liveResult.url).hostname.replace(/^www\./, '');
      } catch {}
    }
    return activeProject?.domain || 'domainkamu.com';
  })();

  const llmsTemplate = `# ${activeProject?.name || geoDomain}

> Ringkasan singkat 1-2 kalimat tentang produk atau layanan ${geoDomain}.

Website: https://${geoDomain}

## Halaman Utama
- [Beranda](https://${geoDomain}/)
- [Tentang Kami](https://${geoDomain}/about)
- [Harga / Layanan](https://${geoDomain}/pricing)
- [Blog / Panduan](https://${geoDomain}/blog)

## Sitemap
- [Sitemap XML](https://${geoDomain}/sitemap.xml)
`;

  const handleCopyLlms = async () => {
    try {
      await navigator.clipboard.writeText(llmsTemplate);
      setLlmsCopied(true);
      showToast(lang === 'id' ? 'Template llms.txt disalin!' : 'llms.txt template copied!');
      setTimeout(() => setLlmsCopied(false), 2000);
    } catch {}
  };

  const projectId = activeProject?.id || 'default';

  const loadAudit = useCallback(async () => {
    setLoading(true);
    try {
      const domainQuery = activeProject?.domain ? `&domain=${encodeURIComponent(activeProject.domain)}` : '';
      const res = await fetch(`/api/site-audit?projectId=${projectId}${domainQuery}`);
      const json = (await res.json()) as SiteAuditResponse;
      setData(json);
    } finally {
      setLoading(false);
    }
  }, [projectId, activeProject?.domain]);

  useEffect(() => {
    loadAudit();
  }, [loadAudit]);

  const handleToggleIssue = async (issue: SiteIssue) => {
    const res = await fetch('/api/site-audit', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        projectId,
        domain: activeProject?.domain || null,
        issueId: issue.id,
        fixed: !issue.fixed,
      }),
    });
    const json = (await res.json()) as SiteAuditResponse;
    setData(json);
    refreshProjects();
    showToast(
      !issue.fixed
        ? lang === 'id'
          ? 'Issue ditandai selesai! Health Score diperbarui.'
          : 'Issue marked fixed! Health Score updated.'
        : lang === 'id'
        ? 'Issue dibuka kembali.'
        : 'Issue reopened.'
    );
  };

  const handleRecrawl = async () => {
    setRecrawling(true);
    try {
      const res = await fetch('/api/site-audit', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, domain: activeProject?.domain || null, action: 'recrawl' }),
      });
      const json = (await res.json()) as SiteAuditResponse;
      setData(json);
      showToast(lang === 'id' ? 'Audit ulang selesai!' : 'Re-crawl completed!');
    } finally {
      setTimeout(() => setRecrawling(false), 450);
    }
  };

  const handleLiveScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!liveUrl.trim()) return;
    if (!consumeDailyQuota('audit')) return;
    setScanningLive(true);
    setLiveError(null);
    try {
      const res = await fetch('/api/audit-live', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: liveUrl.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        setLiveError(json.error || (lang === 'id' ? 'Gagal memindai URL.' : 'Failed to scan URL.'));
        setLiveResult(null);
      } else {
        setLiveResult(json as LiveAuditResult);
        showToast(lang === 'id' ? 'Scan URL asli selesai!' : 'Live URL scan completed!');
      }
    } catch {
      setLiveError(lang === 'id' ? 'Tidak dapat terhubung ke server.' : 'Could not reach audit endpoint.');
    } finally {
      setScanningLive(false);
    }
  };

  const handleExport = () => {
    if (!data) return;
    exportToCsv(
      `amex-seo-site-audit-${activeProject?.domain || 'project'}.csv`,
      ['Issue', 'Severity', 'Priority', 'Affected URLs', 'Status', 'Solution'],
      data.issues.map((i) => [
        lang === 'id' ? i.titleId : i.titleEn,
        i.severity,
        i.priority,
        i.affectedUrls,
        i.fixed ? 'Fixed' : 'Pending',
        lang === 'id' ? i.solutionId : i.solutionEn,
      ])
    );
  };

  const filteredIssues = (data?.issues || []).filter((i) => {
    if (filter === 'pending') return !i.fixed;
    if (filter === 'fixed') return i.fixed;
    return true;
  });

  const score = data?.healthScore ?? 0;
  const strokeDashoffset = 251.2 - (251.2 * score) / 100;

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">{dict.siteAudit.title}</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">{dict.siteAudit.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 no-print">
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
            onClick={() => window.print()}
            className="px-4 py-2 rounded-full text-xs font-medium bg-[var(--surface-card)] border border-[var(--border-hairline)] hover:bg-[var(--surface-subtle)] inline-flex items-center gap-1.5 transition"
          >
            <Printer className="w-3.5 h-3.5" />
            {dict.common.exportPdf}
          </button>
          <button
            type="button"
            onClick={handleRecrawl}
            disabled={recrawling}
            className="px-4 py-2 rounded-full text-xs font-medium bg-[#0071e3] text-white hover:bg-[#0077ed] inline-flex items-center gap-1.5 transition shadow-sm disabled:opacity-70"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${recrawling ? 'animate-spin' : ''}`} />
            {recrawling ? dict.siteAudit.rechecking : dict.siteAudit.recheck}
          </button>
        </div>
      </div>

      {/* GEO & AEO Readiness + /llms.txt Template Generator */}
      <div className="bento-card p-5 sm:p-6 flex flex-col gap-4 no-print">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold tracking-tight flex items-center gap-2">
              <Bot className="w-4 h-4 text-violet-500" />
              {lang === 'id'
                ? 'Kesiapan GEO & AEO + Template /llms.txt'
                : 'GEO & AEO Readiness + /llms.txt Generator'}
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              {lang === 'id'
                ? `Checklist kesiapan AI Search untuk ${geoDomain} & template /llms.txt siap pakai.`
                : `AI Search readiness checklist for ${geoDomain} with a ready-to-use /llms.txt template.`}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyLlms}
            className="px-4 py-2 rounded-full text-xs font-medium bg-[#0071e3] hover:bg-[#0077ed] text-white inline-flex items-center gap-1.5 transition shrink-0"
          >
            {llmsCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {llmsCopied
              ? lang === 'id' ? 'Tersalin!' : 'Copied!'
              : lang === 'id' ? 'Salin Template llms.txt' : 'Copy llms.txt Template'}
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {[
            {
              label: 'JSON-LD Schema',
              ok: liveResult ? liveResult.signals.hasSchema : null,
            },
            {
              label: 'FAQPage (AEO)',
              ok: liveResult ? liveResult.signals.hasFaqSchema : null,
            },
            {
              label: 'Canonical Tag',
              ok: liveResult ? Boolean(liveResult.signals.canonical) : null,
            },
            {
              label: 'Single H1 Tag',
              ok: liveResult ? liveResult.signals.h1Count === 1 : null,
            },
          ].map((item) => (
            <div
              key={item.label}
              className="p-3.5 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] flex flex-col gap-1"
            >
              <span className="text-[var(--text-secondary)]">{item.label}</span>
              <span
                className={`text-sm font-semibold ${
                  item.ok === true
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : item.ok === false
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-[var(--text-tertiary)]'
                }`}
              >
                {item.ok === true
                  ? lang === 'id' ? 'Siap ✓' : 'Ready ✓'
                  : item.ok === false
                  ? lang === 'id' ? 'Perlu Ditambah' : 'Missing'
                  : lang === 'id' ? 'Scan dulu' : 'Scan first'}
              </span>
            </div>
          ))}
        </div>

        <pre className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-[11px] sm:text-xs font-mono overflow-x-auto leading-relaxed">
          <code>{llmsTemplate}</code>
        </pre>
      </div>

      {/* One-Click Fix Generator (Copy-Ready HTML / JSON-LD / robots.txt) */}
      {(() => {
        const brandName = activeProject?.name || geoDomain;
        const fixItems = [
          {
            id: 'meta',
            title: 'Meta Description & Canonical Tag',
            needed: liveResult
              ? !liveResult.signals.metaDescription || !liveResult.signals.canonical
              : true,
            code: `<meta name="description" content="Ringkasan singkat 120–155 karakter mengenai layanan ${brandName} dan keunggulan utamanya." />\n<link rel="canonical" href="https://${geoDomain}/" />`,
          },
          {
            id: 'schema',
            title: 'JSON-LD Schema (Organization + FAQPage)',
            needed: liveResult
              ? !liveResult.signals.hasSchema || !liveResult.signals.hasFaqSchema
              : true,
            code: `<script type="application/ld+json">\n${JSON.stringify(
              {
                '@context': 'https://schema.org',
                '@graph': [
                  {
                    '@type': 'Organization',
                    name: brandName,
                    url: `https://${geoDomain}`,
                  },
                  {
                    '@type': 'FAQPage',
                    mainEntity: [
                      {
                        '@type': 'Question',
                        name: `Apa itu ${brandName}?`,
                        acceptedAnswer: {
                          '@type': 'Answer',
                          text: `${brandName} adalah layanan yang tersedia melalui https://${geoDomain}.`,
                        },
                      },
                    ],
                  },
                ],
              },
              null,
              2
            )}\n</script>`,
          },
          {
            id: 'robots',
            title: 'robots.txt Ramah Google & AI Search',
            needed: true,
            code: `User-agent: *\nAllow: /\n\nUser-agent: GPTBot\nUser-agent: PerplexityBot\nUser-agent: ClaudeBot\nUser-agent: Google-Extended\nAllow: /\n\nSitemap: https://${geoDomain}/sitemap.xml`,
          },
        ];

        return (
          <div className="bento-card p-5 sm:p-6 flex flex-col gap-4 no-print">
            <div>
              <h2 className="text-base font-semibold tracking-tight flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#0071e3]" />
                {lang === 'id'
                  ? 'One-Click Fix Generator (Kode Siap Pakai)'
                  : 'One-Click Fix Generator (Copy-Ready Code)'}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                {lang === 'id'
                  ? `Potongan kode otomatis untuk ${geoDomain} — tinggal salin dan tempel di <head> atau root domain Anda.`
                  : `Auto-generated snippets for ${geoDomain} — copy and paste into your <head> or domain root.`}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3">
              {fixItems.map((fix) => (
                <div
                  key={fix.id}
                  className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] flex flex-col gap-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <span>{fix.title}</span>
                      {liveResult && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            fix.needed
                              ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                              : 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {fix.needed
                            ? lang === 'id' ? 'Disarankan' : 'Recommended'
                            : lang === 'id' ? 'Sudah Terpasang' : 'Detected'}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => copyFixSnippet(fix.id, fix.code)}
                      className="px-3 py-1 rounded-full text-[11px] font-medium bg-[#0071e3] hover:bg-[#0077ed] text-white inline-flex items-center gap-1 transition"
                    >
                      {copiedFixId === fix.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      {copiedFixId === fix.id
                        ? lang === 'id' ? 'Tersalin!' : 'Copied!'
                        : lang === 'id' ? 'Salin Kode' : 'Copy Code'}
                    </button>
                  </div>
                  <pre className="p-3 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] text-[11px] font-mono overflow-x-auto leading-relaxed">
                    <code>{fix.code}</code>
                  </pre>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Live URL Scanner (Real Crawler API) */}
      <div className="bento-card p-5 sm:p-6 flex flex-col gap-4 no-print">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold tracking-tight flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#0071e3]" />
              {lang === 'id' ? 'Live URL Crawler (Scan Website Asli)' : 'Live URL Crawler (Real Website Scan)'}
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              {lang === 'id'
                ? 'Cek status HTTP, TTFB, title, meta description, canonical, H1, alt gambar, & JSON-LD secara langsung.'
                : 'Inspect real HTTP status, TTFB, title, meta description, canonical, H1, image alt text, & JSON-LD.'}
            </p>
          </div>
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/12 text-emerald-700 dark:text-emerald-400">
            POST /api/audit-live
          </span>
        </div>

        <form onSubmit={handleLiveScan} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Globe className="w-4 h-4 text-[var(--text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={liveUrl}
              onChange={(e) => setLiveUrl(e.target.value)}
              placeholder="https://domainkamu.com"
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-sm focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
            />
          </div>
          <button
            type="submit"
            disabled={scanningLive}
            className="px-5 py-2.5 rounded-full bg-[#0071e3] hover:bg-[#0077ed] text-white text-sm font-medium transition whitespace-nowrap disabled:opacity-70 inline-flex items-center justify-center gap-2"
          >
            {scanningLive && <RefreshCw className="w-4 h-4 animate-spin" />}
            {scanningLive
              ? lang === 'id'
                ? 'Memindai...'
                : 'Scanning...'
              : lang === 'id'
              ? 'Scan URL Asli'
              : 'Scan Live URL'}
          </button>
        </form>

        {liveError && (
          <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400">
            {liveError}
          </div>
        )}

        {liveResult && (
          <div className="flex flex-col gap-4 pt-3 border-t border-[var(--border-hairline)]">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="p-3 rounded-2xl bg-[var(--surface-subtle)]">
                <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Health Score</div>
                <div className="text-xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {liveResult.healthScore}%
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-[var(--surface-subtle)]">
                <div className="text-[10px] uppercase text-[var(--text-tertiary)]">HTTP Status</div>
                <div className="text-xl font-semibold tabular-nums">{liveResult.status}</div>
              </div>
              <div className="p-3 rounded-2xl bg-[var(--surface-subtle)]">
                <div className="text-[10px] uppercase text-[var(--text-tertiary)]">TTFB</div>
                <div className="text-xl font-semibold tabular-nums">{liveResult.ttfbMs} ms</div>
              </div>
              <div className="p-3 rounded-2xl bg-[var(--surface-subtle)]">
                <div className="text-[10px] uppercase text-[var(--text-tertiary)]">HTML Size</div>
                <div className="text-xl font-semibold tabular-nums">{liveResult.htmlSizeKb} KB</div>
              </div>
              <div className="p-3 rounded-2xl bg-[var(--surface-subtle)] col-span-2 sm:col-span-1">
                <div className="text-[10px] uppercase text-[var(--text-tertiary)]">H1 / Links</div>
                <div className="text-xl font-semibold tabular-nums">
                  {liveResult.signals.h1Count} / {liveResult.signals.totalLinks}
                </div>
              </div>
            </div>

            {liveResult.pageSpeed && (
              <div className="p-4 rounded-2xl bg-[var(--accent-soft)] border border-[var(--border-hairline)] flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--accent-text)] flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5" />
                    Google PageSpeed Insights ({liveResult.pageSpeed.strategy})
                  </span>
                  {liveResult.pageSpeed.error && (
                    <span className="text-[11px] text-amber-600 dark:text-amber-400">
                      {liveResult.pageSpeed.error}
                    </span>
                  )}
                </div>
                {!liveResult.pageSpeed.error && (() => {
                  const ps = liveResult.pageSpeed;
                  const perfTone =
                    ps.performanceScore == null
                      ? ''
                      : ps.performanceScore >= 90
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : ps.performanceScore >= 50
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-rose-500';
                  const seoTone =
                    ps.seoScore == null
                      ? ''
                      : ps.seoScore >= 90
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : ps.seoScore >= 50
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-rose-500';
                  const lcpTone =
                    ps.lcpMs == null
                      ? ''
                      : ps.lcpMs <= 2500
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : ps.lcpMs <= 4000
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-rose-500';
                  const clsTone =
                    ps.cls == null
                      ? ''
                      : ps.cls <= 0.1
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : ps.cls <= 0.25
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-rose-500';
                  const inpTone =
                    ps.inpMs == null
                      ? ''
                      : ps.inpMs <= 200
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : ps.inpMs <= 500
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-rose-500';

                  const tips: { tone: 'bad' | 'warn' | 'good'; title: string; advice: string }[] = [];
                  if (ps.lcpMs != null && ps.lcpMs > 2500) {
                    tips.push({
                      tone: ps.lcpMs > 4000 ? 'bad' : 'warn',
                      title: `LCP ${(ps.lcpMs / 1000).toFixed(2)}s (Target < 2.5s)`,
                      advice:
                        lang === 'id'
                          ? 'Elemen utama/gambar hero terlalu lama tampil. Ubah ke WebP/AVIF, hapus loading="lazy" pada gambar paling atas, tambahkan fetchpriority="high", dan preload font utama.'
                          : 'Hero element loads slowly. Convert hero images to WebP/AVIF, remove lazy-loading above the fold, add fetchpriority="high", and preload key fonts.',
                    });
                  }
                  if (ps.performanceScore != null && ps.performanceScore < 90) {
                    tips.push({
                      tone: ps.performanceScore < 50 ? 'bad' : 'warn',
                      title: `Performance ${ps.performanceScore}/100`,
                      advice:
                        lang === 'id'
                          ? 'Tunda JS/CSS yang menghambat render (defer/async), kompres gambar, dan aktifkan cache CDN Cloudflare agar skor mendekati 90+.'
                          : 'Defer render-blocking JS/CSS, compress assets, and enable CDN caching to push toward 90+.',
                    });
                  }
                  if (ps.cls != null && ps.cls > 0.1) {
                    tips.push({
                      tone: ps.cls > 0.25 ? 'bad' : 'warn',
                      title: `CLS ${ps.cls} (Target < 0.1)`,
                      advice:
                        lang === 'id'
                          ? 'Tata letak bergeser saat dimuat. Selalu tentukan width dan height pada gambar, banner, atau iframe.'
                          : 'Layout shifts during load. Always set explicit width and height on images, banners, and iframes.',
                    });
                  }
                  if (ps.inpMs != null && ps.inpMs > 200) {
                    tips.push({
                      tone: ps.inpMs > 500 ? 'bad' : 'warn',
                      title: `INP ${ps.inpMs}ms (Target < 200ms)`,
                      advice:
                        lang === 'id'
                          ? 'Kurangi JavaScript berat di main thread atau pecah script pihak ketiga agar respon klik terasa instan.'
                          : 'Reduce heavy main-thread JS and split third-party scripts for snappier clicks.',
                    });
                  }
                  if (ps.seoScore != null && ps.seoScore < 100) {
                    tips.push({
                      tone: ps.seoScore < 90 ? 'warn' : 'good',
                      title: `SEO Score ${ps.seoScore}/100`,
                      advice:
                        lang === 'id'
                          ? 'Sudah kuat! Lengkapi meta description, alt text gambar, dan teks link yang deskriptif untuk menyentuh 100.'
                          : 'Strong baseline! Finish missing meta descriptions, alt attributes, and descriptive links to reach 100.',
                    });
                  }
                  if (tips.length === 0) {
                    tips.push({
                      tone: 'good',
                      title: lang === 'id' ? 'Skor PageSpeed Sangat Baik!' : 'Excellent PageSpeed!',
                      advice:
                        lang === 'id'
                          ? 'Seluruh metrik inti berada di zona hijau. Pertahankan ukuran gambar dan script tetap ringan.'
                          : 'All core metrics are in the green zone. Keep assets and scripts lightweight.',
                    });
                  }

                  return (
                    <>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center">
                        <div className="p-2.5 rounded-xl bg-[var(--surface-elevated)]">
                          <div className="text-[10px] text-[var(--text-tertiary)] uppercase">Performance</div>
                          <div className={`text-lg font-semibold tabular-nums ${perfTone}`}>
                            {ps.performanceScore ?? '—'}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[var(--surface-elevated)]">
                          <div className="text-[10px] text-[var(--text-tertiary)] uppercase">SEO Score</div>
                          <div className={`text-lg font-semibold tabular-nums ${seoTone}`}>
                            {ps.seoScore ?? '—'}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[var(--surface-elevated)]">
                          <div className="text-[10px] text-[var(--text-tertiary)] uppercase">LCP</div>
                          <div className={`text-lg font-semibold tabular-nums ${lcpTone}`}>
                            {ps.lcpMs != null ? `${(ps.lcpMs / 1000).toFixed(2)}s` : '—'}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[var(--surface-elevated)]">
                          <div className="text-[10px] text-[var(--text-tertiary)] uppercase">CLS</div>
                          <div className={`text-lg font-semibold tabular-nums ${clsTone}`}>
                            {ps.cls ?? '—'}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[var(--surface-elevated)] col-span-2 sm:col-span-1">
                          <div className="text-[10px] text-[var(--text-tertiary)] uppercase">INP</div>
                          <div className={`text-lg font-semibold tabular-nums ${inpTone}`}>
                            {ps.inpMs != null ? `${ps.inpMs}ms` : '—'}
                          </div>
                        </div>
                      </div>

                      {/* Diagnosis & Actionable Solutions */}
                      <div className="pt-2 border-t border-[var(--border-hairline)] flex flex-col gap-2">
                        <div className="text-[11px] font-semibold text-[var(--text-primary)]">
                          {lang === 'id'
                            ? 'Kenapa Skornya Segini & Cara Menaikkannya:'
                            : 'Why This Score & How to Improve:'}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {tips.map((t) => (
                            <div
                              key={t.title}
                              className={`p-3 rounded-xl text-[11px] leading-relaxed border ${
                                t.tone === 'bad'
                                  ? 'bg-rose-500/8 border-rose-500/20'
                                  : t.tone === 'warn'
                                  ? 'bg-amber-500/8 border-amber-500/20'
                                  : 'bg-emerald-500/8 border-emerald-500/20'
                              }`}
                            >
                              <div className="font-semibold text-[var(--text-primary)]">{t.title}</div>
                              <p className="text-[var(--text-secondary)] mt-0.5">{t.advice}</p>
                            </div>
                          ))}
                        </div>

                        {ps.opportunities && ps.opportunities.length > 0 && (
                          <div className="mt-1 p-3 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)]">
                            <div className="text-[11px] font-semibold mb-1.5">
                              {lang === 'id'
                                ? 'Peluang Optimasi Asli dari Google Lighthouse:'
                                : 'Top Opportunities from Google Lighthouse:'}
                            </div>
                            <ul className="flex flex-col gap-1 text-[11px]">
                              {ps.opportunities.map((op) => (
                                <li key={op.id} className="flex items-center justify-between gap-2">
                                  <span className="text-[var(--text-secondary)] truncate">{op.title}</span>
                                  <span className="font-semibold tabular-nums text-amber-600 dark:text-amber-400 shrink-0">
                                    ~{(op.savingsMs / 1000).toFixed(2)}s
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </>
                  );
                })()}
              </div>
            )}

            <div className="text-xs text-[var(--text-secondary)] flex flex-col gap-1">
              <div>
                <strong className="text-[var(--text-primary)]">Title ({liveResult.signals.titleLength}):</strong>{' '}
                {liveResult.signals.title || '—'}
              </div>
              <div>
                <strong className="text-[var(--text-primary)]">Meta Desc ({liveResult.signals.metaDescriptionLength}):</strong>{' '}
                {liveResult.signals.metaDescription || '—'}
              </div>
              <div>
                <strong className="text-[var(--text-primary)]">Issues found:</strong>{' '}
                {liveResult.issues.length}
              </div>
            </div>

            {liveResult.issues.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {liveResult.issues.map((iss) => (
                  <div
                    key={iss.id}
                    className="p-3 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] flex flex-col gap-1"
                  >
                    <div className="text-xs font-semibold flex items-center justify-between gap-2">
                      <span>{lang === 'id' ? iss.titleId : iss.titleEn}</span>
                      <span className="uppercase text-[10px] opacity-75">{iss.severity}</span>
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      {lang === 'id' ? iss.solutionId : iss.solutionEn}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Health Score + Smart Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 bento-card p-6 flex items-center gap-5">
          <div className="relative w-24 h-24 shrink-0">
            <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="none"
                stroke="var(--surface-subtle)"
                strokeWidth="10"
              />
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="none"
                stroke={score >= 85 ? '#34c759' : score >= 70 ? '#ff9f0a' : '#ff3b30'}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray="251.2"
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-700"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-2xl font-semibold tabular-nums">{score}%</span>
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">{dict.siteAudit.healthScore}</span>
            <span className="text-xs text-[var(--text-secondary)]">
              {data?.crawledUrls ?? 0} {dict.siteAudit.crawledUrls}
            </span>
            <div className="flex flex-wrap gap-1.5 mt-1 text-[11px] font-medium">
              <span className="px-2 py-0.5 rounded-full bg-rose-500/12 text-rose-500 tabular-nums">
                {data?.counts.errors ?? 0} Err
              </span>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/12 text-amber-600 dark:text-amber-400 tabular-nums">
                {data?.counts.warnings ?? 0} Warn
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 tabular-nums">
                {data?.counts.fixed ?? 0} Fix
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 bento-card p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Sparkles className="w-4 h-4 text-[#0071e3]" />
            {dict.siteAudit.aiSummaryTitle}
          </div>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            {data
              ? lang === 'id'
                ? data.summaryRecommendationId
                : data.summaryRecommendationEn
              : '—'}
          </p>

          {/* Core Web Vitals inline */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[var(--border-hairline)]">
            {(data?.coreWebVitals || []).map((cwv) => {
              const cls =
                cwv.status === 'good'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : cwv.status === 'needs_improvement'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-rose-500';
              return (
                <div key={cwv.metric} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--surface-subtle)]">
                  <div className="flex items-center gap-2">
                    <Activity className={`w-4 h-4 ${cls}`} />
                    <span className="text-xs font-semibold">{cwv.metric}</span>
                  </div>
                  <span className={`text-sm font-semibold tabular-nums ${cls}`}>
                    {cwv.value}
                    {cwv.unit}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Issues Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight">{dict.siteAudit.issuesTitle}</h2>
        <div className="flex items-center p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] no-print">
          {(['all', 'pending', 'fixed'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition ${
                filter === f
                  ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              {f === 'all'
                ? dict.siteAudit.filterAll
                : f === 'pending'
                ? dict.siteAudit.filterPending
                : dict.siteAudit.filterFixed}
            </button>
          ))}
        </div>
      </div>

      {/* Issue Cards with Solutions */}
      {loading ? (
        <div className="h-64 rounded-3xl bg-[var(--surface-subtle)] animate-pulse" />
      ) : (
        <div className="flex flex-col gap-4">
          {filteredIssues.map((issue) => {
            const Icon =
              issue.severity === 'error'
                ? AlertCircle
                : issue.severity === 'warning'
                ? AlertTriangle
                : Info;
            const sevClass =
              issue.severity === 'error'
                ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                : issue.severity === 'warning'
                ? 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
                : 'bg-[#0071e3]/12 text-[#0066cc] dark:text-[#409cff]';
            const prioClass =
              issue.priority === 'high'
                ? 'text-rose-500'
                : issue.priority === 'medium'
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-[var(--text-tertiary)]';

            return (
              <div
                key={issue.id}
                className={`bento-card p-5 sm:p-6 transition ${issue.fixed ? 'opacity-70' : ''}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${sevClass}`}>
                      {issue.fixed ? <CheckCircle2 className="w-5 h-5 text-emerald-500" /> : <Icon className="w-5 h-5" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className={`text-base font-semibold tracking-tight ${issue.fixed ? 'line-through' : ''}`}>
                          {lang === 'id' ? issue.titleId : issue.titleEn}
                        </h3>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${sevClass}`}>
                          {dict.siteAudit.severity[issue.severity]}
                        </span>
                        <span className={`text-[11px] font-medium ${prioClass}`}>
                          • {dict.siteAudit.priority[issue.priority]}
                        </span>
                      </div>
                      <div className="text-xs text-[var(--text-tertiary)] mt-1 tabular-nums">
                        {issue.affectedUrls} {dict.siteAudit.affectedUrls}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleIssue(issue)}
                    className={`no-print px-4 py-2 rounded-full text-xs font-medium transition shrink-0 ${
                      issue.fixed
                        ? 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]'
                        : 'bg-emerald-500 text-white hover:bg-emerald-600 shadow-sm'
                    }`}
                  >
                    {issue.fixed ? dict.siteAudit.reopen : dict.siteAudit.markFixed}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4 pt-4 border-t border-[var(--border-hairline)]">
                  <div className="p-3.5 rounded-2xl bg-[var(--surface-subtle)]">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-1">
                      {dict.siteAudit.problemSummary}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {lang === 'id' ? issue.summaryId : issue.summaryEn}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[var(--accent-soft)]">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-text)] mb-1">
                      {dict.siteAudit.recommendedFix}
                    </div>
                    <p className="text-xs text-[var(--text-primary)] leading-relaxed">
                      {lang === 'id' ? issue.solutionId : issue.solutionEn}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-emerald-500/8 border border-emerald-500/15">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-1">
                      {dict.siteAudit.expectedImpact}
                    </div>
                    <p className="text-xs text-[var(--text-primary)] leading-relaxed">
                      {lang === 'id' ? issue.impactId : issue.impactEn}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
          {filteredIssues.length === 0 && (
            <div className="bento-card p-8 text-center text-sm text-[var(--text-tertiary)]">
              {dict.common.noResults}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function SiteAuditPage() {
  return (
    <AppShell>
      <SiteAuditContent />
    </AppShell>
  );
}
