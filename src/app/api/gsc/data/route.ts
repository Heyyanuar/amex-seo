import { NextRequest, NextResponse } from 'next/server';
import { getD1 } from '@/lib/d1';
import { refreshGscToken } from '@/lib/gsc';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const email = (searchParams.get('email') || '').trim().toLowerCase();
  const domain = (searchParams.get('domain') || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');

  if (!email) {
    return NextResponse.json({ connected: false, error: 'email is required' }, { status: 400 });
  }

  const db = await getD1();
  if (!db) {
    return NextResponse.json({ connected: false });
  }

  const tokenRow = await db
    .prepare('SELECT access_token, refresh_token, expires_at FROM gsc_tokens WHERE user_email = ?')
    .bind(email)
    .first<{ access_token: string; refresh_token: string | null; expires_at: number }>();

  if (!tokenRow) {
    return NextResponse.json({ connected: false });
  }

  let accessToken = tokenRow.access_token;
  if (Date.now() > tokenRow.expires_at - 60_000 && tokenRow.refresh_token) {
    const refreshed = await refreshGscToken(tokenRow.refresh_token);
    if (refreshed?.access_token) {
      accessToken = refreshed.access_token;
      const newExp = Date.now() + Number(refreshed.expires_in || 3600) * 1000;
      await db
        .prepare('UPDATE gsc_tokens SET access_token = ?, expires_at = ?, updated_at = ? WHERE user_email = ?')
        .bind(accessToken, newExp, new Date().toISOString(), email)
        .run();
    }
  }

  // List verified sites in Search Console
  const sitesRes = await fetch('https://www.googleapis.com/webmasters/v3/sites', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!sitesRes.ok) {
    return NextResponse.json({ connected: false, error: 'Token expired. Please reconnect GSC.' });
  }
  const sitesJson = (await sitesRes.json()) as {
    siteEntry?: { siteUrl: string; permissionLevel: string }[];
  };
  const sites = (sitesJson.siteEntry || []).map((s) => s.siteUrl);

  if (sites.length === 0) {
    return NextResponse.json({ connected: true, sites: [], siteUrl: null, queries: [], pages: [], summary: null });
  }

  // Match requested domain (prefers sc-domain:domain then URL prefix)
  let siteUrl = sites[0];
  if (domain) {
    const matched =
      sites.find((s) => s === `sc-domain:${domain}`) ||
      sites.find((s) => s.toLowerCase().includes(domain));
    if (matched) siteUrl = matched;
  }

  const endDate = new Date();
  const startDate = new Date(Date.now() - 1000 * 60 * 60 * 24 * 28);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);

  const queryGsc = async (dimensions: string[], rowLimit: number) => {
    const res = await fetch(
      `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          startDate: fmt(startDate),
          endDate: fmt(endDate),
          dimensions,
          rowLimit,
        }),
      }
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      rows?: { keys: string[]; clicks: number; impressions: number; ctr: number; position: number }[];
    };
    return data.rows || [];
  };

  const [queryRows, pageRows] = await Promise.all([
    queryGsc(['query'], 25),
    queryGsc(['page'], 10),
  ]);

  const totalClicks = queryRows.reduce((s, r) => s + (r.clicks || 0), 0);
  const totalImpressions = queryRows.reduce((s, r) => s + (r.impressions || 0), 0);
  const avgCtr = totalImpressions > 0 ? Math.round((totalClicks / totalImpressions) * 1000) / 10 : 0;
  const avgPosition =
    queryRows.length > 0
      ? Math.round((queryRows.reduce((s, r) => s + (r.position || 0), 0) / queryRows.length) * 10) / 10
      : 0;

  return NextResponse.json({
    connected: true,
    sites,
    siteUrl,
    range: `${fmt(startDate)} → ${fmt(endDate)}`,
    summary: {
      clicks: totalClicks,
      impressions: totalImpressions,
      ctr: avgCtr,
      position: avgPosition,
    },
    queries: queryRows.map((r) => ({
      keyword: r.keys[0],
      clicks: r.clicks,
      impressions: r.impressions,
      ctr: Math.round((r.ctr || 0) * 1000) / 10,
      position: Math.round((r.position || 0) * 10) / 10,
    })),
    pages: pageRows.map((r) => ({
      url: r.keys[0],
      clicks: r.clicks,
      impressions: r.impressions,
      ctr: Math.round((r.ctr || 0) * 1000) / 10,
      position: Math.round((r.position || 0) * 10) / 10,
    })),
  });
}
