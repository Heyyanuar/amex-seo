import { NextRequest, NextResponse } from 'next/server';
import { getD1 } from '@/lib/d1';

export interface CollectedEvent {
  site: string;
  event: string;
  path: string;
  source: string;
  isAiReferral: boolean;
  device: 'mobile' | 'tablet' | 'desktop';
  ts: number;
}

const AI_DOMAINS = [
  { match: 'chatgpt.com', label: 'ChatGPT Referral' },
  { match: 'chat.openai.com', label: 'ChatGPT Referral' },
  { match: 'perplexity.ai', label: 'Perplexity AI' },
  { match: 'gemini.google.com', label: 'Gemini Referral' },
  { match: 'claude.ai', label: 'Claude Referral' },
  { match: 'copilot.microsoft.com', label: 'Copilot Referral' },
];

const SOCIAL_DOMAINS = [
  { match: 'threads.net', label: 'Threads' },
  { match: 'threads.com', label: 'Threads' },
  { match: 'instagram.com', label: 'Instagram' },
  { match: 'l.instagram.com', label: 'Instagram' },
  { match: 'tiktok.com', label: 'TikTok' },
  { match: 'youtube.com', label: 'YouTube' },
  { match: 'youtu.be', label: 'YouTube' },
  { match: 'facebook.com', label: 'Facebook' },
  { match: 'fb.com', label: 'Facebook' },
  { match: 'fb.watch', label: 'Facebook' },
  { match: 'l.facebook.com', label: 'Facebook' },
  { match: 'lm.facebook.com', label: 'Facebook' },
  { match: 'm.facebook.com', label: 'Facebook' },
];

function classifyReferrer(ref: string, utmSource = ''): { source: string; isAiReferral: boolean } {
  const utm = utmSource.toLowerCase().trim();
  if (utm) {
    if (utm.includes('thread')) return { source: 'Threads', isAiReferral: false };
    if (utm.includes('instagram') || utm === 'ig') return { source: 'Instagram', isAiReferral: false };
    if (utm.includes('tiktok')) return { source: 'TikTok', isAiReferral: false };
    if (utm.includes('youtube') || utm === 'yt') return { source: 'YouTube', isAiReferral: false };
    if (utm.includes('facebook') || utm === 'fb') return { source: 'Facebook', isAiReferral: false };
    for (const ai of AI_DOMAINS) {
      if (utm.includes(ai.match.split('.')[0])) return { source: ai.label, isAiReferral: true };
    }
  }
  if (!ref) return { source: 'Direct / None', isAiReferral: false };
  const lower = ref.toLowerCase();
  for (const ai of AI_DOMAINS) {
    if (lower.includes(ai.match)) return { source: ai.label, isAiReferral: true };
  }
  for (const soc of SOCIAL_DOMAINS) {
    if (lower.includes(soc.match)) return { source: soc.label, isAiReferral: false };
  }
  if (lower.includes('google.')) return { source: 'Google Organic', isAiReferral: false };
  if (lower.includes('bing.')) return { source: 'Bing Organic', isAiReferral: false };
  try {
    return { source: new URL(ref).hostname.replace(/^www\./, ''), isAiReferral: false };
  } catch {
    return { source: 'Referral', isAiReferral: false };
  }
}

const globalEvents = globalThis as unknown as { __amexCollectedEvents?: CollectedEvent[] };
if (!globalEvents.__amexCollectedEvents) globalEvents.__amexCollectedEvents = [];

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const site = searchParams.get('site');
  const db = await getD1();
  if (db) {
    try {
      const stmt = site
        ? db
            .prepare(
              'SELECT site, event, path, source, is_ai_referral, device, ts FROM analytics_events WHERE site = ? ORDER BY ts DESC LIMIT 50'
            )
            .bind(site)
        : db.prepare(
            'SELECT site, event, path, source, is_ai_referral, device, ts FROM analytics_events ORDER BY ts DESC LIMIT 50'
          );
      const { results } = await stmt.all<{
        site: string;
        event: string;
        path: string;
        source: string;
        is_ai_referral: number;
        device: 'mobile' | 'tablet' | 'desktop';
        ts: number;
      }>();
      const events = (results || []).map((r) => ({
        site: r.site,
        event: r.event,
        path: r.path,
        source: r.source,
        isAiReferral: Boolean(r.is_ai_referral),
        device: r.device,
        ts: r.ts,
      }));
      return NextResponse.json({ storage: 'd1', total: events.length, events }, { headers: corsHeaders });
    } catch {}
  }

  const events = site
    ? globalEvents.__amexCollectedEvents!.filter((e) => e.site === site)
    : globalEvents.__amexCollectedEvents!;
  return NextResponse.json(
    { storage: 'memory', total: events.length, events: events.slice(-50).reverse() },
    { headers: corsHeaders }
  );
}

export async function POST(req: NextRequest) {
  try {
    const rawText = await req.text();
    const body = rawText ? JSON.parse(rawText) : {};
    const width = Number(body?.width || 1280);
    const { source, isAiReferral } = classifyReferrer(
      String(body?.referrer || ''),
      String(body?.utmSource || '')
    );
    const country = (req.headers.get('cf-ipcountry') || req.headers.get('CF-IPCountry') || 'ID').toUpperCase();
    const entry: CollectedEvent = {
      site: String(body?.site || 'unknown'),
      event: String(body?.event || 'pageview'),
      path: String(body?.path || '/'),
      source,
      isAiReferral,
      device: width < 768 ? 'mobile' : width < 1024 ? 'tablet' : 'desktop',
      ts: Number(body?.ts || Date.now()),
    };

    const db = await getD1();
    let storage: 'd1' | 'memory' = 'memory';
    if (db) {
      try {
        await db
          .prepare(
            'INSERT INTO analytics_events (site, event, path, source, is_ai_referral, device, ts, country) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
          )
          .bind(
            entry.site,
            entry.event,
            entry.path,
            entry.source,
            entry.isAiReferral ? 1 : 0,
            entry.device,
            entry.ts,
            country
          )
          .run();
        storage = 'd1';
      } catch {}
    }

    if (storage === 'memory') {
      globalEvents.__amexCollectedEvents!.push(entry);
      if (globalEvents.__amexCollectedEvents!.length > 500) {
        globalEvents.__amexCollectedEvents!.shift();
      }
    }

    return NextResponse.json({ ok: true, storage, entry }, { status: 201, headers: corsHeaders });
  } catch {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400, headers: corsHeaders });
  }
}
