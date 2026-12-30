import { NextRequest, NextResponse } from 'next/server';
import { getD1 } from '@/lib/d1';
import type { CoreWebVital, SiteAuditResponse, SiteIssue } from '@/lib/types';

async function buildRealAudit(projectId: string, domainFilter?: string | null): Promise<SiteAuditResponse> {
  const db = await getD1();
  let latest: {
    id?: number;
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
          'SELECT id, url, health_score, issues_count, crawled_at, issues_json, cwv_json FROM audit_history ORDER BY crawled_at DESC LIMIT 50'
        )
        .all<{
          id: number;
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

  const fixedCount = parsedIssues.filter((i) => i.fixed).length;
  const openIssues = parsedIssues.filter((i) => !i.fixed);
  const errCount = parsedIssues.length
    ? openIssues.filter((i) => i.severity === 'error').length
    : latest?.issues_count || 0;
  const warnCount = openIssues.filter((i) => i.severity === 'warning').length;
  const noticeCount = openIssues.filter((i) => i.severity === 'notice').length;

  return {
    projectId,
    lastCrawledAt: latest?.crawled_at || '',
    crawledUrls: totalAudits,
    healthScore: latest?.health_score || 0,
    counts: {
      errors: errCount,
      warnings: warnCount,
      notices: noticeCount,
      fixed: fixedCount,
    },
    coreWebVitals: parsedCwv,
    issues: parsedIssues,
    summaryRecommendationId: latest
      ? openIssues.length > 0
        ? `Hasil scan terakhir (${latest.url}) mencatat Health Score ${latest.health_score}% dengan ${openIssues.length} temuan belum selesai. Perbaiki prioritas tertinggi di bawah untuk meningkatkan skor SEO Anda.`
        : `Luar biasa! Hasil scan terakhir (${latest.url}) mencatat Health Score ${latest.health_score}% dan seluruh temuan telah diselesaikan.`
      : 'Belum ada data audit untuk proyek ini. Jalankan Live URL Crawler di halaman Site Audit untuk mulai memindai.',
    summaryRecommendationEn: latest
      ? openIssues.length > 0
        ? `Latest scan (${latest.url}) recorded a Health Score of ${latest.health_score}% with ${openIssues.length} pending findings. Fix the highest priority items below to raise your score.`
        : `Great job! Latest scan (${latest.url}) recorded a Health Score of ${latest.health_score}% and all findings are resolved.`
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
  const projectId = String(body?.projectId || 'default');
  const domainFilter = body?.domain ? String(body.domain).trim().toLowerCase() : null;
  const issueId = body?.issueId ? String(body.issueId) : null;
  const fixedFlag = Boolean(body?.fixed);

  if (issueId) {
    const db = await getD1();
    if (db) {
      try {
        const res = await db
          .prepare('SELECT id, url, health_score, issues_json FROM audit_history ORDER BY crawled_at DESC LIMIT 50')
          .all<{ id: number; url: string; health_score: number; issues_json: string | null }>();
        const rows = res.results || [];
        const target = domainFilter
          ? rows.find((r) => r.url.toLowerCase().includes(domainFilter))
          : rows[0];

        if (target?.issues_json) {
          const issues = JSON.parse(target.issues_json) as SiteIssue[];
          let scoreDelta = 0;
          const updated = issues.map((iss) => {
            if (iss.id !== issueId) return iss;
            const prevFixed = Boolean(iss.fixed);
            if (prevFixed !== fixedFlag) {
              const weight = iss.severity === 'error' ? 10 : iss.severity === 'warning' ? 6 : 3;
              scoreDelta = fixedFlag ? weight : -weight;
            }
            return { ...iss, fixed: fixedFlag };
          });

          const openCount = updated.filter((i) => !i.fixed).length;
          const nextScore = Math.max(0, Math.min(100, (target.health_score || 0) + scoreDelta));

          await db
            .prepare('UPDATE audit_history SET issues_json = ?, issues_count = ?, health_score = ? WHERE id = ?')
            .bind(JSON.stringify(updated), openCount, nextScore, target.id)
            .run();
        }
      } catch {}
    }
  }

  return NextResponse.json(await buildRealAudit(projectId, domainFilter));
}
