import { NextRequest, NextResponse } from 'next/server';
import { getD1 } from '@/lib/d1';
import type { SiteAuditResponse } from '@/lib/types';

async function buildRealAudit(projectId: string): Promise<SiteAuditResponse> {
  const db = await getD1();
  let latest: {
    url: string;
    health_score: number;
    issues_count: number;
    crawled_at: string;
  } | null = null;
  let totalAudits = 0;

  if (db) {
    try {
      const res = await db
        .prepare('SELECT url, health_score, issues_count, crawled_at FROM audit_history ORDER BY crawled_at DESC LIMIT 50')
        .all<{ url: string; health_score: number; issues_count: number; crawled_at: string }>();
      const rows = res.results || [];
      totalAudits = rows.length;
      latest = rows[0] || null;
    } catch {}
  }

  return {
    projectId,
    lastCrawledAt: latest?.crawled_at || '',
    crawledUrls: totalAudits,
    healthScore: latest?.health_score || 0,
    counts: {
      errors: latest?.issues_count || 0,
      warnings: 0,
      notices: 0,
      fixed: 0,
    },
    coreWebVitals: [],
    issues: [],
    summaryRecommendationId: latest
      ? `Hasil scan terakhir (${latest.url}) mencatat Health Score ${latest.health_score}% dengan ${latest.issues_count} temuan. Jalankan Live URL Crawler di atas untuk memperbarui data & melihat skor PageSpeed Insights terbaru.`
      : 'Belum ada data audit. Masukkan URL website Anda pada kotak Live URL Crawler di atas untuk mulai memindai.',
    summaryRecommendationEn: latest
      ? `Latest scan (${latest.url}) recorded a Health Score of ${latest.health_score}% with ${latest.issues_count} findings. Run the Live URL Crawler above to refresh metrics and PageSpeed Insights.`
      : 'No audit data yet. Enter your website URL in the Live URL Crawler above to start scanning.',
  };
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get('projectId') || 'default';
  return NextResponse.json(await buildRealAudit(projectId));
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const projectId = body?.projectId || 'default';
  return NextResponse.json(await buildRealAudit(projectId));
}
