import { NextRequest, NextResponse } from 'next/server';
import { getD1 } from '@/lib/d1';

async function runDailyAudit(origin: string) {
  const db = await getD1();
  if (!db) {
    return { scanned: 0, results: [], error: 'D1 unavailable' };
  }

  const res = await db
    .prepare('SELECT id, name, domain FROM projects ORDER BY created_at DESC LIMIT 20')
    .all<{ id: string; name: string; domain: string }>();

  const projects = res.results || [];
  const results: { domain: string; healthScore?: number; issues?: number; error?: string }[] = [];

  for (const p of projects) {
    try {
      const scanRes = await fetch(`${origin}/api/audit-live`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: `https://${p.domain}`,
          withPageSpeed: true,
          strategy: 'mobile',
        }),
        signal: AbortSignal.timeout(25000),
      });
      const json = (await scanRes.json()) as {
        healthScore?: number;
        issues?: unknown[];
        error?: string;
      };
      if (scanRes.ok) {
        results.push({
          domain: p.domain,
          healthScore: json.healthScore,
          issues: Array.isArray(json.issues) ? json.issues.length : 0,
        });
      } else {
        results.push({ domain: p.domain, error: json.error || `HTTP ${scanRes.status}` });
      }
    } catch (err) {
      results.push({
        domain: p.domain,
        error: err instanceof Error ? err.message : 'Scan timeout',
      });
    }
  }

  return {
    scanned: projects.length,
    ranAt: new Date().toISOString(),
    results,
  };
}

export async function GET(req: NextRequest) {
  const origin = new URL(req.url).origin;
  const summary = await runDailyAudit(origin);
  return NextResponse.json(summary);
}

export async function POST(req: NextRequest) {
  const origin = new URL(req.url).origin;
  const summary = await runDailyAudit(origin);
  return NextResponse.json(summary);
}
