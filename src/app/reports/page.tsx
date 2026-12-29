'use client';

import React, { useEffect, useState } from 'react';
import { FileText, Printer, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useApp } from '@/components/AppProvider';
import type { SiteAuditResponse, WebAnalyticsResponse } from '@/lib/types';

const BRANDING_KEY = 'amex_seo_whitelabel_branding_v1';

interface GscSummaryData {
  connected: boolean;
  siteUrl?: string | null;
  range?: string;
  summary?: { clicks: number; impressions: number; ctr: number; position: number } | null;
  queries?: { keyword: string; clicks: number; impressions: number; ctr: number; position: number }[];
}

function ReportsContent() {
  const { user, lang, activeProject } = useApp();
  const [agencyName, setAgencyName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [footerNote, setFooterNote] = useState('');

  const [audit, setAudit] = useState<SiteAuditResponse | null>(null);
  const [analytics, setAnalytics] = useState<WebAnalyticsResponse | null>(null);
  const [gsc, setGsc] = useState<GscSummaryData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(BRANDING_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { agencyName?: string; logoUrl?: string; footerNote?: string };
        if (parsed.agencyName) setAgencyName(parsed.agencyName);
        if (parsed.logoUrl) setLogoUrl(parsed.logoUrl);
        if (parsed.footerNote) setFooterNote(parsed.footerNote);
      }
    } catch {}
  }, []);

  const saveBranding = (next: { agencyName: string; logoUrl: string; footerNote: string }) => {
    setAgencyName(next.agencyName);
    setLogoUrl(next.logoUrl);
    setFooterNote(next.footerNote);
    try {
      localStorage.setItem(BRANDING_KEY, JSON.stringify(next));
    } catch {}
  };

  useEffect(() => {
    const projectId = activeProject?.id || 'default';
    const domainQuery = activeProject?.domain ? `&domain=${encodeURIComponent(activeProject.domain)}` : '';
    setLoading(true);

    const gscPromise = user?.email
      ? fetch(`/api/gsc/data?email=${encodeURIComponent(user.email)}${domainQuery}`)
          .then((r) => r.json())
          .catch(() => null)
      : Promise.resolve(null);

    Promise.all([
      fetch(`/api/site-audit?projectId=${projectId}${domainQuery}`).then((r) => r.json()).catch(() => null),
      fetch(`/api/analytics?projectId=${projectId}&range=30d`).then((r) => r.json()).catch(() => null),
      gscPromise,
    ])
      .then(([sData, aData, gData]) => {
        setAudit(sData);
        setAnalytics(aData);
        setGsc(gData);
      })
      .finally(() => setLoading(false));
  }, [activeProject?.id, activeProject?.domain, user?.email]);

  const displayBrand = agencyName.trim() || 'AMEX SEO';
  const displayLogo = logoUrl.trim() || '/logo.jpg';
  const projectLabel = activeProject?.domain || 'domainkamu.com';
  const todayLabel = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const aiVisits = (analytics?.sources || [])
    .filter((s) => s.category === 'ai')
    .reduce((sum, s) => sum + (Number(s.visitors) || 0), 0);

  return (
    <div className="flex flex-col gap-6">
      {/* Toolbar (hidden when printing to PDF) */}
      <div className="flex flex-wrap items-end justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight flex items-center gap-2">
            <FileText className="w-6 h-6 text-[#0071e3]" />
            {lang === 'id' ? 'White-Label Client Report' : 'White-Label Client Report'}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {lang === 'id'
              ? 'Sesuaikan nama & logo agensi Anda lalu ekspor laporan klien siap kirim dalam format PDF.'
              : 'Customize your agency name & logo and export a client-ready PDF report.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="px-5 py-2.5 rounded-full text-xs font-medium bg-[#0071e3] hover:bg-[#0077ed] text-white inline-flex items-center gap-1.5 shadow-sm transition"
        >
          <Printer className="w-4 h-4" />
          {lang === 'id' ? 'Export / Cetak PDF' : 'Export / Print PDF'}
        </button>
      </div>

      {/* Branding Customizer (hidden when printing) */}
      <div className="bento-card p-5 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-4 no-print">
        <div>
          <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
            {lang === 'id' ? 'Nama Agensi / Brand' : 'Agency / Brand Name'}
          </label>
          <input
            type="text"
            value={agencyName}
            onChange={(e) => saveBranding({ agencyName: e.target.value, logoUrl, footerNote })}
            placeholder="AMEX SEO"
            className="w-full px-3.5 py-2 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-sm focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
            {lang === 'id' ? 'URL Logo Agensi (opsional)' : 'Agency Logo URL (optional)'}
          </label>
          <input
            type="url"
            value={logoUrl}
            onChange={(e) => saveBranding({ agencyName, logoUrl: e.target.value, footerNote })}
            placeholder="https://agensi.com/logo.png"
            className="w-full px-3.5 py-2 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-sm focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
            {lang === 'id' ? 'Catatan Footer Laporan' : 'Report Footer Note'}
          </label>
          <input
            type="text"
            value={footerNote}
            onChange={(e) => saveBranding({ agencyName, logoUrl, footerNote: e.target.value })}
            placeholder={lang === 'id' ? 'Disiapkan untuk klien' : 'Prepared for client'}
            className="w-full px-3.5 py-2 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-sm focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
          />
        </div>
      </div>

      {/* Printable Report Canvas */}
      <div className="bento-card p-6 sm:p-10 bg-[var(--surface-elevated)] flex flex-col gap-8">
        {/* Report Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[var(--border-hairline)]">
          <div className="flex items-center gap-3.5">
            <img
              src={displayLogo}
              alt={displayBrand}
              className="w-11 h-11 rounded-2xl object-cover shadow-sm bg-[var(--surface-subtle)]"
            />
            <div>
              <div className="text-lg font-semibold tracking-tight">{displayBrand}</div>
              <div className="text-xs text-[var(--text-tertiary)]">
                {lang === 'id' ? 'Laporan Performa SEO & AI Search' : 'SEO & AI Search Performance Report'}
              </div>
            </div>
          </div>
          <div className="text-right text-xs">
            <div className="font-semibold text-[var(--text-primary)]">{projectLabel}</div>
            <div className="text-[var(--text-tertiary)] mt-0.5">{todayLabel}</div>
          </div>
        </div>

        {/* Summary KPIs */}
        {loading ? (
          <div className="h-24 rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-[var(--surface-subtle)]">
              <div className="text-[11px] text-[var(--text-secondary)]">Health Score</div>
              <div className="text-2xl font-semibold tabular-nums mt-1">{audit?.healthScore ?? 0}%</div>
            </div>
            <div className="p-4 rounded-2xl bg-[var(--surface-subtle)]">
              <div className="text-[11px] text-[var(--text-secondary)]">
                {gsc?.connected ? 'Klik Organik (GSC)' : 'Pengunjung (30h)'}
              </div>
              <div className="text-2xl font-semibold tabular-nums mt-1">
                {gsc?.connected && gsc.summary
                  ? gsc.summary.clicks.toLocaleString('id-ID')
                  : (analytics?.summary?.uniqueVisitors ?? 0).toLocaleString('id-ID')}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-[var(--surface-subtle)]">
              <div className="text-[11px] text-[var(--text-secondary)]">Posisi Rata-rata (GSC)</div>
              <div className="text-2xl font-semibold tabular-nums mt-1">
                {gsc?.connected && gsc.summary ? `#${gsc.summary.position}` : '—'}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-[var(--surface-subtle)]">
              <div className="text-[11px] text-[var(--text-secondary)]">AI Search Referrals</div>
              <div className="text-2xl font-semibold tabular-nums mt-1">{aiVisits}</div>
            </div>
          </div>
        )}

        {/* Top Keywords from GSC */}
        {gsc?.connected && gsc.queries && gsc.queries.length > 0 && (
          <div className="flex flex-col gap-3">
            <h2 className="text-base font-semibold tracking-tight flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#0071e3]" />
              {lang === 'id' ? 'Top 10 Keyword Organik (Google Search Console)' : 'Top 10 Organic Keywords (GSC)'}
            </h2>
            <div className="table-wrapper">
              <table className="text-xs sm:text-sm">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wider text-[var(--text-tertiary)] border-b border-[var(--border-hairline)]">
                    <th className="py-2 pr-3 font-medium">Keyword</th>
                    <th className="py-2 px-3 font-medium text-right">Klik</th>
                    <th className="py-2 px-3 font-medium text-right">Impresi</th>
                    <th className="py-2 px-3 font-medium text-right">CTR</th>
                    <th className="py-2 pl-3 font-medium text-right">Posisi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {gsc.queries.slice(0, 10).map((q) => (
                    <tr key={q.keyword}>
                      <td className="py-2 pr-3 font-medium">{q.keyword}</td>
                      <td className="py-2 px-3 text-right tabular-nums font-semibold">{q.clicks}</td>
                      <td className="py-2 px-3 text-right tabular-nums">{q.impressions}</td>
                      <td className="py-2 px-3 text-right tabular-nums">{q.ctr}%</td>
                      <td className="py-2 pl-3 text-right tabular-nums">#{q.position}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Top Site Audit Findings */}
        <div className="flex flex-col gap-3">
          <h2 className="text-base font-semibold tracking-tight">
            {lang === 'id' ? 'Prioritas Perbaikan Site Audit' : 'Top Site Audit Priorities'}
          </h2>
          {(audit?.issues || []).filter((i) => !i.fixed).length === 0 ? (
            <div className="p-4 rounded-2xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              {lang === 'id' ? 'Tidak ada isu teknis kritis saat ini.' : 'No critical technical issues right now.'}
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {(audit?.issues || [])
                .filter((i) => !i.fixed)
                .slice(0, 5)
                .map((iss) => (
                  <div
                    key={iss.id}
                    className="p-3.5 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] flex items-start gap-2.5 text-xs"
                  >
                    <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-[var(--text-primary)]">
                        {lang === 'id' ? iss.titleId : iss.titleEn}
                      </div>
                      <p className="text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                        {lang === 'id' ? iss.solutionId : iss.solutionEn}
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>

        {/* Report Footer */}
        <div className="pt-5 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-tertiary)]">
          <span>{footerNote.trim() || `${displayBrand} • ${projectLabel}`}</span>
          <span>{todayLabel}</span>
        </div>
      </div>
    </div>
  );
}

export default function ReportsPage() {
  return (
    <AppShell>
      <ReportsContent />
    </AppShell>
  );
}
