import { NextRequest, NextResponse } from 'next/server';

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

function classifyReferrer(ref: string): { source: string; isAiReferral: boolean } {
  if (!ref) return { source: 'Direct / None', isAiReferral: false };
  const lower = ref.toLowerCase();
  for (const ai of AI_DOMAINS) {
    if (lower.includes(ai.match)) return { source: ai.label, isAiReferral: true };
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
  const events = site
    ? globalEvents.__amexCollectedEvents!.filter((e) => e.site === site)
    : globalEvents.__amexCollectedEvents!;
  return NextResponse.json(
    { total: events.length, events: events.slice(-50).reverse() },
    { headers: corsHeaders }
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const width = Number(body?.width || 1280);
    const { source, isAiReferral } = classifyReferrer(String(body?.referrer || ''));
    const entry: CollectedEvent = {
      site: String(body?.site || 'unknown'),
      event: String(body?.event || 'pageview'),
      path: String(body?.path || '/'),
      source,
      isAiReferral,
      device: width < 768 ? 'mobile' : width < 1024 ? 'tablet' : 'desktop',
      ts: Number(body?.ts || Date.now()),
    };
    globalEvents.__amexCollectedEvents!.push(entry);
    if (globalEvents.__amexCollectedEvents!.length > 500) {
      globalEvents.__amexCollectedEvents!.shift();
    }
    return NextResponse.json({ ok: true, entry }, { status: 201, headers: corsHeaders });
  } catch {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400, headers: corsHeaders });
  }
}
