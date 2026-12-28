import { NextRequest, NextResponse } from 'next/server';
import { validateApiKeyIfPresent } from '@/lib/api-auth';
import type { SearchIntent } from '@/lib/types';

function detectIntent(kw: string): SearchIntent {
  const s = kw.toLowerCase();
  if (/(beli|harga|promo|diskon|download|gratis|free|pricing|buy|order|daftar|sewa|jasa)/.test(s)) {
    return 'transactional';
  }
  if (/(terbaik|rekomendasi|review|banding|vs|alternatif|best|compare|top)/.test(s)) {
    return 'commercial';
  }
  if (/(login|masuk|resmi|official|website|alamat|kontak)/.test(s)) {
    return 'navigational';
  }
  return 'informational';
}

function detectTopic(kw: string): string {
  const s = kw.toLowerCase();
  if (/(gratis|free|harga|pricing|murah|biaya|excel)/.test(s)) return 'Harga & Gratis';
  if (/(terbaik|review|rekomendasi|banding|vs|best|alternatif)/.test(s)) return 'Perbandingan';
  if (/(cara|tutorial|panduan|tips|apa|bagaimana|how|what|why|kenapa)/.test(s)) return 'Panduan & FAQ';
  if (/(android|ios|web|pc|offline|cloud|download|app)/.test(s)) return 'Platform & Fitur';
  if (/(umkm|toko|cafe|restoran|barbershop|laundry|business)/.test(s)) return 'Segmen Bisnis';
  return 'Topik Utama';
}

export async function POST(req: NextRequest) {
  const keyCheck = await validateApiKeyIfPresent(req);
  if (!keyCheck.ok) return keyCheck.response;
  try {
    const body = await req.json();
    const rawList: string[] = Array.isArray(body?.keywords)
      ? body.keywords
      : String(body?.keywords || '')
          .split(/[\n,]+/)
          .map((s) => s.trim())
          .filter(Boolean);

    if (rawList.length === 0) {
      return NextResponse.json({ error: 'Provide at least one keyword' }, { status: 400 });
    }

    const groups = new Map<string, { keyword: string; intent: SearchIntent }[]>();
    for (const kw of rawList.slice(0, 200)) {
      const topic = detectTopic(kw);
      const list = groups.get(topic) || [];
      list.push({ keyword: kw, intent: detectIntent(kw) });
      groups.set(topic, list);
    }

    const clusters = Array.from(groups.entries()).map(([name, items]) => ({
      name,
      count: items.length,
      primaryIntent: items[0]?.intent || 'informational',
      keywords: items,
    }));

    return NextResponse.json({
      totalKeywords: rawList.length,
      totalClusters: clusters.length,
      clusters,
    });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}
