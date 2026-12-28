import { NextRequest, NextResponse } from 'next/server';
import { generateKeywordResearch } from '@/lib/seo-engine';
import type { Language, TimeRange } from '@/lib/types';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q') || 'aplikasi kasir';
  const range = (searchParams.get('range') || '30d') as TimeRange;
  const lang = (searchParams.get('lang') || 'id') as Language;

  const data = generateKeywordResearch(q, range, lang);
  return NextResponse.json(data);
}
