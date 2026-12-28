import { NextRequest, NextResponse } from 'next/server';
import { getD1 } from '@/lib/d1';
import type { CoreWebVital, SiteAuditResponse, SiteIssue } from '@/lib/types';

async function buildRealAudit(projectId: string, domainFilter?: string | null): Promise<SiteAuditResponse> {
  const db = await getD1();
  let latest: {
    url: string;
    health_score: number;
    issues_count: number;
    crawled_at: string;
    issues_json: string | null;
    cwv_json: string | null;
  } | null = null;
  let totalAudits = 0;

  if (db) {
    try {
      const res = await db
        .prepare(
          'SELECT url, health_score, issues_count, crawled_at, issues_json, cwv_json FROM audit_history ORDER BY crawled_at DESC LIMIT 50'
        )
        .all<{
          url: string;
          health_score: number;
          issues_count: number;
          crawled_at: string;
          issues_json: string | null;
          cwv_json: string | null;
        }>();
      const rows = res.results || [];
      totalAudits = rows.length;
      if (domainFilter) {
        const clean = domainFilter.toLowerCase();
        latest = rows.find((r) => r.url.toLowerCase().includes(clean)) || null;
      } else {
        latest = rows[0] || null;
      }
    } catch {}
  }

  let parsedIssues: SiteIssue[] = [];
  let parsedCwv: CoreWebVital[] = [];
  try {
    if (latest?.issues_json) parsedIssues = JSON.parse(latest.issues_json) as SiteIssue[];
  } catch {}
  try {
    if (latest?.cwv_json) parsedCwv = JSON.parse(latest.cwv_json) as CoreWebVital[];
  } catch {}

  const errCount = parsedIssues.length
    ? parsedIssues.filter((i) => i.severity === 'error').length
    : latest?.issues_count || 0;
  const warnCount = parsedIssues.filter((i) => i.severity === 'warning').length;
  const noticeCount = parsedIssues.filter((i) => i.severity === 'notice').length;

  return {
    projectId,
    lastCrawledAt: latest?.crawled_at || '',
    crawledUrls: totalAudits,
    healthScore: latest?.health_score || 0,
    counts: {
      errors: errCount,
      warnings: warnCount,
      notices: noticeCount,
      fixed: 0,
    },
    coreWebVitals: parsedCwv,
    issues: parsedIssues,
    summaryRecommendationId: latest
      ? latest.issues_count > 0
        ? `Hasil scan terakhir (${latest.url}) mencatat Health Score ${latest.health_score}% dengan ${latest.issues_count} temuan. Perbaiki prioritas tertinggi di bawah untuk meningkatkan skor SEO Anda.`
        : `Luar biasa! Hasil scan terakhir (${latest.url}) mencatat Health Score ${latest.health_score}% tanpa temuan kritis.`
      : 'Belum ada data audit untuk proyek ini. Jalankan Live URL Crawler di halaman Site Audit untuk mulai memindai.',
    summaryRecommendationEn: latest
      ? latest.issues_count > 0
        ? `Latest scan (${latest.url}) recorded a Health Score of ${latest.health_score}% with ${latest.issues_count} findings. Fix the highest priority items below to raise your score.`
        : `Great job! Latest scan (${latest.url}) recorded a Health Score of ${latest.health_score}% with no critical issues.`
      : 'No audit data for this project yet. Run the Live URL Crawler on the Site Audit page to start scanning.',
  };
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get('projectId') || 'default';
  const domain = searchParams.get('domain');
  return NextResponse.json(await buildRealAudit(projectId, domain));
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const projectId = body?.projectId || 'default';
  return NextResponse.json(await buildRealAudit(projectId, body?.domain));
}
