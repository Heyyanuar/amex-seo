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
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useApp } from '@/components/AppProvider';
import { exportToCsv } from '@/lib/export';
import type { SiteAuditResponse, SiteIssue } from '@/lib/types';

function SiteAuditContent() {
  const { dict, lang, activeProject, refreshProjects, showToast } = useApp();
  const [data, setData] = useState<SiteAuditResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [recrawling, setRecrawling] = useState(false);
  const [filter, setFilter] = useState<'all' | 'pending' | 'fixed'>('all');

  const projectId = activeProject?.id || 'proj-kasirku';

  const loadAudit = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/site-audit?projectId=${projectId}`);
      const json = (await res.json()) as SiteAuditResponse;
      setData(json);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadAudit();
  }, [loadAudit]);

  const handleToggleIssue = async (issue: SiteIssue) => {
    const res = await fetch('/api/site-audit', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId, issueId: issue.id, fixed: !issue.fixed }),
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
        body: JSON.stringify({ projectId, action: 'recrawl' }),
      });
      const json = (await res.json()) as SiteAuditResponse;
      setData(json);
      showToast(lang === 'id' ? 'Audit ulang selesai!' : 'Re-crawl completed!');
    } finally {
      setTimeout(() => setRecrawling(false), 450);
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
