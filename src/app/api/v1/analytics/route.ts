import { NextRequest, NextResponse } from 'next/server';
import { validateApiKeyIfPresent } from '@/lib/api-auth';
import { getD1 } from '@/lib/d1';

/**
 * Public API v1 — Cookie-Free Analytics Reader (1 credit / request)
 * Returns aggregated traffic, AI referrals, top countries, and custom events for a site domain.
 */
export async function GET(req: NextRequest) {
  const keyCheck = await validateApiKeyIfPresent(req, 1);
  if (!keyCheck.ok) return keyCheck.response;

  const { searchParams } = new URL(req.url);
  const site = (searchParams.get('site') || '').trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '').toLowerCase();
  const days = Math.min(90, Math.max(1, Number(searchParams.get('days') || 30)));

  if (!site) {
    return NextResponse.json({ error: 'Query parameter "site" is required.' }, { status: 400 });
  }

  const db = await getD1();
  if (!db) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  const since = new Date(Date.now() - days * 86400 * 1000).toISOString();

  try {
    const [totals, topPages, topCountries, customEvents] = await Promise.all([
      db
        .prepare(
          `SELECT
            COUNT(*) as totalEvents,
            SUM(CASE WHEN event = 'pageview' THEN 1 ELSE 0 END) as pageviews,
            SUM(CASE WHEN is_ai_referral = 1 THEN 1 ELSE 0 END) as aiReferrals
           FROM analytics_events WHERE site = ? AND created_at >= ?`
        )
        .bind(site, since)
        .first<{ totalEvents: number; pageviews: number; aiReferrals: number }>(),
      db
        .prepare(
          `SELECT path, COUNT(*) as views FROM analytics_events
           WHERE site = ? AND event = 'pageview' AND created_at >= ?
           GROUP BY path ORDER BY views DESC LIMIT 10`
        )
        .bind(site, since)
        .all<{ path: string; views: number }>(),
      db
        .prepare(
          `SELECT COALESCE(country, 'Unknown') as country, COUNT(*) as visits FROM analytics_events
           WHERE site = ? AND created_at >= ?
           GROUP BY country ORDER BY visits DESC LIMIT 10`
        )
        .bind(site, since)
        .all<{ country: string; visits: number }>(),
      db
        .prepare(
          `SELECT event, COUNT(*) as count FROM analytics_events
           WHERE site = ? AND event != 'pageview' AND created_at >= ?
           GROUP BY event ORDER BY count DESC LIMIT 10`
        )
        .bind(site, since)
        .all<{ event: string; count: number }>(),
    ]);

    return NextResponse.json({
      site,
      days,
      creditsUsed: 1,
      summary: {
        totalEvents: Number(totals?.totalEvents || 0),
        pageviews: Number(totals?.pageviews || 0),
        aiReferrals: Number(totals?.aiReferrals || 0),
      },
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
