import { NextRequest, NextResponse } from 'next/server';
import { getD1 } from '@/lib/d1';
import type { TimeRange, WebAnalyticsResponse } from '@/lib/types';

const COUNTRY_NAMES: Record<string, string> = {
  ID: 'Indonesia',
  SG: 'Singapore',
  MY: 'Malaysia',
  US: 'United States',
  GB: 'United Kingdom',
  AU: 'Australia',
  JP: 'Japan',
  KR: 'South Korea',
  TH: 'Thailand',
  PH: 'Philippines',
  VN: 'Vietnam',
  IN: 'India',
  DE: 'Germany',
  NL: 'Netherlands',
};

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get('projectId') || 'default';
  const range = (searchParams.get('range') || '30d') as TimeRange;

  const db = await getD1();
  let events: {
    site: string;
    event: string;
    path: string;
    source: string;
    is_ai_referral: number;
    device: string;
    country: string | null;
    ts: number;
  }[] = [];

  if (db) {
    try {
      const res = await db
        .prepare('SELECT site, event, path, source, is_ai_referral, device, country, ts FROM analytics_events ORDER BY ts DESC LIMIT 500')
        .all<{
          site: string;
          event: string;
          path: string;
          source: string;
          is_ai_referral: number;
          device: string;
          country: string | null;
          ts: number;
        }>();
      events = res.results || [];
    } catch {}
  }

  const total = events.length;
  const aiCount = events.filter((e) => e.is_ai_referral === 1).length;

  const sourceMap = new Map<string, { visitors: number; isAi: boolean }>();
  const pageMap = new Map<string, number>();
  const deviceMap = new Map<string, number>();
  const countryMap = new Map<string, number>();
  const eventMap = new Map<string, number>();
  const dayMap = new Map<string, { visitors: number; aiReferrals: number }>();

  for (const e of events) {
    const src = sourceMap.get(e.source) || { visitors: 0, isAi: e.is_ai_referral === 1 };
    src.visitors += 1;
    sourceMap.set(e.source, src);

    if (e.event && e.event !== 'pageview') {
      eventMap.set(e.event, (eventMap.get(e.event) || 0) + 1);
    }

    pageMap.set(e.path, (pageMap.get(e.path) || 0) + 1);
    deviceMap.set(e.device, (deviceMap.get(e.device) || 0) + 1);

    const code = (e.country || 'ID').toUpperCase();
    countryMap.set(code, (countryMap.get(code) || 0) + 1);

    const day = new Date(e.ts).toISOString().slice(5, 10);
    const d = dayMap.get(day) || { visitors: 0, aiReferrals: 0 };
    d.visitors += 1;
    if (e.is_ai_referral === 1) d.aiReferrals += 1;
    dayMap.set(day, d);
  }

  const response: WebAnalyticsResponse = {
    projectId,
    range,
    liveVisitors: 0,
    summary: {
      uniqueVisitors: total,
      totalVisits: total,
      viewsPerVisit: total > 0 ? 1 : 0,
      avgDurationSec: 0,
      aiTrafficShare: total > 0 ? Math.round((aiCount / total) * 1000) / 10 : 0,
      deltaVisitors: 0,
      deltaVisits: 0,
      deltaDuration: 0,
    },
    timeseries: Array.from(dayMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([label, v]) => ({
        label,
        visitors: v.visitors,
        visits: v.visitors,
        pageviews: v.visitors,
        aiReferrals: v.aiReferrals,
      })),
    sources: Array.from(sourceMap.entries())
      .map(([source, v]) => ({
        source,
        category: v.isAi ? ('ai' as const) : ('referral' as const),
        visitors: v.visitors,
        share: total > 0 ? Math.round((v.visitors / total) * 1000) / 10 : 0,
        delta: 0,
      }))
      .sort((a, b) => b.visitors - a.visitors),
    pages: Array.from(pageMap.entries())
      .map(([path, visitors]) => ({
        path,
        title: path,
        visitors,
        viewsPerVisit: 1,
        bounceRate: 0,
      }))
      .sort((a, b) => b.visitors - a.visitors)
      .slice(0, 10),
    countries: Array.from(countryMap.entries())
      .map(([code, visitors]) => ({
        country: COUNTRY_NAMES[code] || code,
        code,
        visitors,
        share: total > 0 ? Math.round((visitors / total) * 1000) / 10 : 0,
      }))
      .sort((a, b) => b.visitors - a.visitors),
    devices: Array.from(deviceMap.entries()).map(([device, visitors]) => ({
      device,
      visitors,
      share: total > 0 ? Math.round((visitors / total) * 1000) / 10 : 0,
    })),
    events: Array.from(eventMap.entries())
      .map(([event, count]) => ({
        event,
        count,
        conversionRate: total > 0 ? Math.round((count / total) * 1000) / 10 : 0,
        delta: 0,
      }))
      .sort((a, b) => b.count - a.count),
  };

  return NextResponse.json(response);
}
