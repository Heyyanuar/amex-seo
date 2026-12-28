import { NextRequest, NextResponse } from 'next/server';
import { validateApiKeyIfPresent } from '@/lib/api-auth';
import { getD1 } from '@/lib/d1';

const SOCIAL_SOURCES = ['Threads', 'Instagram', 'TikTok', 'YouTube', 'Facebook'];

/**
 * Public API v1 — Cookie-Free Analytics Reader (1 credit / request)
 * Returns aggregated traffic, AI referrals, social referrals (Threads, Instagram, TikTok,
 * YouTube, Facebook), top countries, and custom events for a site domain.
 */
export async function GET(req: NextRequest) {
  const keyCheck = await validateApiKeyIfPresent(req, 1, true);
  if (!keyCheck.ok) return keyCheck.response;

  const { searchParams } = new URL(req.url);
  const site = (searchParams.get('site') || '')
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/.*$/, '')
    .toLowerCase();
  const days = Math.min(90, Math.max(1, Number(searchParams.get('days') || 30)));

  if (!site) {
    return NextResponse.json({ error: 'Query parameter "site" is required.' }, { status: 400 });
  }

  const db = await getD1();
  if (!db) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  const sinceTs = Date.now() - days * 86400 * 1000;

  try {
    const [totals, topPages, topCountries, socialRows, customEvents] = await Promise.all([
      db
        .prepare(
          `SELECT
            COUNT(*) as totalEvents,
            SUM(CASE WHEN event = 'pageview' THEN 1 ELSE 0 END) as pageviews,
            SUM(CASE WHEN is_ai_referral = 1 THEN 1 ELSE 0 END) as aiReferrals
           FROM analytics_events WHERE site = ? AND ts >= ?`
        )
        .bind(site, sinceTs)
        .first<{ totalEvents: number; pageviews: number; aiReferrals: number }>(),
      db
        .prepare(
          `SELECT path, COUNT(*) as views FROM analytics_events
           WHERE site = ? AND event = 'pageview' AND ts >= ?
           GROUP BY path ORDER BY views DESC LIMIT 10`
        )
        .bind(site, sinceTs)
        .all<{ path: string; views: number }>(),
      db
        .prepare(
          `SELECT COALESCE(country, 'Unknown') as country, COUNT(*) as visits FROM analytics_events
           WHERE site = ? AND ts >= ?
           GROUP BY country ORDER BY visits DESC LIMIT 10`
        )
        .bind(site, sinceTs)
        .all<{ country: string; visits: number }>(),
      db
        .prepare(
          `SELECT source, COUNT(*) as visits FROM analytics_events
           WHERE site = ? AND ts >= ? AND source IN ('Threads', 'Instagram', 'TikTok', 'YouTube', 'Facebook')
           GROUP BY source ORDER BY visits DESC`
        )
        .bind(site, sinceTs)
        .all<{ source: string; visits: number }>(),
      db
        .prepare(
          `SELECT event, COUNT(*) as count FROM analytics_events
           WHERE site = ? AND event != 'pageview' AND ts >= ?
           GROUP BY event ORDER BY count DESC LIMIT 10`
        )
        .bind(site, sinceTs)
        .all<{ event: string; count: number }>(),
    ]);

    const socialMap = new Map<string, number>();
    for (const row of socialRows.results || []) {
      socialMap.set(row.source, Number(row.visits || 0));
    }
    const socialReferrals = SOCIAL_SOURCES.map((platform) => ({
      platform,
      visits: socialMap.get(platform) || 0,
    }));

    return NextResponse.json({
      site,
      days,
      creditsUsed: 1,
      summary: {
        totalEvents: Number(totals?.totalEvents || 0),
        pageviews: Number(totals?.pageviews || 0),
        aiReferrals: Number(totals?.aiReferrals || 0),
        socialReferrals: socialReferrals.reduce((acc, s) => acc + s.visits, 0),
      },
      socialBreakdown: socialReferrals,
      topPages: topPages.results || [],
      topCountries: topCountries.results || [],
      customEvents: customEvents.results || [],
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Analytics query failed.' },
      { status: 500 }
    );
  }
}
