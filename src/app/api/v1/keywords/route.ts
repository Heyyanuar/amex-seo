import { NextRequest, NextResponse } from 'next/server';
import { validateApiKeyIfPresent } from '@/lib/api-auth';

/**
 * Public API v1 — Keyword & Google Suggest API (1 credit / request)
 * Fetches live Google Autocomplete suggestions + related questions for Indonesia & Asia locales.
 */
export async function GET(req: NextRequest) {
  const keyCheck = await validateApiKeyIfPresent(req, 1, true);
  if (!keyCheck.ok) return keyCheck.response;

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get('q') || '').trim();
  const hl = (searchParams.get('hl') || 'id').trim().toLowerCase();
  const gl = (searchParams.get('gl') || 'ID').trim().toUpperCase();

  if (!q) {
    return NextResponse.json({ error: 'Query parameter "q" is required.' }, { status: 400 });
  }

  const questionPrefixes =
    hl === 'en'
      ? [`what is ${q}`, `how to ${q}`, `best ${q}`]
      : [`apa itu ${q}`, `cara ${q}`, `${q} gratis`];

  const fetchSuggest = async (term: string): Promise<string[]> => {
    try {
      const url = `https://suggestqueries.google.com/complete/search?client=firefox&hl=${encodeURIComponent(hl)}&gl=${encodeURIComponent(gl)}&q=${encodeURIComponent(term)}`;
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; AMEXSEO/1.0)' },
      });
      if (!res.ok) return [];
      const data = (await res.json()) as [string, string[]];
      return Array.isArray(data?.[1]) ? data[1] : [];
    } catch {
      return [];
    }
  };

  const [mainSuggestions, ...qGroups] = await Promise.all([
    fetchSuggest(q),
    ...questionPrefixes.map((p) => fetchSuggest(p)),
  ]);

  const seen = new Set<string>();
  const keywords = mainSuggestions.filter((item) => {
    const low = item.toLowerCase();
    if (seen.has(low)) return false;
    seen.add(low);
    return true;
  });

  const questions = Array.from(new Set(qGroups.flat().map((s) => s.trim()).filter(Boolean))).slice(0, 15);

  return NextResponse.json({
    query: q,
    locale: `${hl}-${gl}`,
    creditsUsed: 1,
    totalKeywords: keywords.length,
    totalQuestions: questions.length,
    keywords,
    questions,
  });
}
