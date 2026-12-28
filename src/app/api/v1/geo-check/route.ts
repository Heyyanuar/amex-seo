import { NextRequest, NextResponse } from 'next/server';
import { validateApiKeyIfPresent } from '@/lib/api-auth';
import { getD1 } from '@/lib/d1';

const AI_BOTS = ['GPTBot', 'PerplexityBot', 'ClaudeBot', 'Google-Extended', 'CCBot'];

/**
 * Public API v1 — AI Search / GEO Visibility Checker (3 credits / request)
 * Checks a domain's real AI-crawler access in robots.txt, structured data readiness,
 * and recorded AI referral hits in Cloudflare D1 analytics_events.
 */
export async function POST(req: NextRequest) {
  const keyCheck = await validateApiKeyIfPresent(req, 3);
  if (!keyCheck.ok) return keyCheck.response;

  try {
    const body = await req.json();
    const rawDomain = String(body?.domain || body?.url || '').trim();
    const domain = rawDomain.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').toLowerCase();

    if (!domain || !domain.includes('.')) {
      return NextResponse.json({ error: 'Valid domain or url is required.' }, { status: 400 });
    }

    const baseUrl = `https://${domain}`;
    const [robotsRes, htmlRes] = await Promise.all([
      fetch(`${baseUrl}/robots.txt`, { headers: { 'User-Agent': 'AMEXSEO-GEOBot/1.0' } }).catch(() => null),
      fetch(baseUrl, { headers: { 'User-Agent': 'AMEXSEO-GEOBot/1.0' } }).catch(() => null),
    ]);

    const robotsText = robotsRes && robotsRes.ok ? await robotsRes.text() : '';
    const html = htmlRes && htmlRes.ok ? await htmlRes.text() : '';

    // Check which AI bots are explicitly blocked in robots.txt
    const botStatus: Record<string, 'allowed' | 'blocked'> = {};
    for (const bot of AI_BOTS) {
      const re = new RegExp(`User-agent:\\s*${bot}[\\s\\S]{0,120}?Disallow:\\s*/\\s*(\\r?\\n|$)`, 'i');
      botStatus[bot] = re.test(robotsText) ? 'blocked' : 'allowed';
    }

    const hasJsonLd = /application\/ld\+json/i.test(html);
    const hasFaqSchema = /"@type"\s*:\s*"FAQPage"/i.test(html);
    const hasOrgSchema = /"@type"\s*:\s*"(Organization|SoftwareApplication|LocalBusiness)"/i.test(html);
    const hasLlmsTxt = await fetch(`${baseUrl}/llms.txt`, { method: 'HEAD' })
      .then((r) => r.ok)
      .catch(() => false);

    let score = 40;
    const allowedCount = Object.values(botStatus).filter((v) => v === 'allowed').length;
    score += Math.round((allowedCount / AI_BOTS.length) * 25);
    if (hasJsonLd) score += 15;
    if (hasFaqSchema) score += 10;
    if (hasOrgSchema) score += 5;
    if (hasLlmsTxt) score += 5;

    // Real AI referrals recorded in AMEX Analytics D1
    let aiReferrals30d = 0;
    const db = await getD1();
    if (db) {
      try {
        const since = new Date(Date.now() - 30 * 86400 * 1000).toISOString();
        const row = await db
          .prepare(
            "SELECT COUNT(*) as cnt FROM analytics_events WHERE site = ? AND is_ai_referral = 1 AND created_at >= ?"
          )
          .bind(domain, since)
          .first<{ cnt: number }>();
        aiReferrals30d = Number(row?.cnt || 0);
      } catch {}
    }

    const recommendations: string[] = [];
    if (!hasJsonLd) recommendations.push('Add JSON-LD structured data (Organization / SoftwareApplication).');
    if (!hasFaqSchema) recommendations.push('Add FAQPage schema to improve AI Overviews & citation extraction.');
    if (!hasLlmsTxt) recommendations.push('Publish /llms.txt summarizing your product, pricing, and key URLs.');
    if (allowedCount < AI_BOTS.length) {
      recommendations.push('Review robots.txt — one or more AI crawlers are currently disallowed.');
    }

    return NextResponse.json({
      domain,
      creditsUsed: 3,
      geoScore: Math.min(100, score),
      aiCrawlers: botStatus,
      signals: {
        hasRobotsTxt: Boolean(robotsText),
        hasLlmsTxt,
        hasJsonLd,
        hasOrgSchema,
        hasFaqSchema,
      },
      aiReferrals30d,
      recommendations,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'GEO check failed.' },
      { status: 500 }
    );
  }
}
