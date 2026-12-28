import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const cfCountry = (
    req.headers.get('cf-ipcountry') ||
    req.headers.get('CF-IPCountry') ||
    'ID'
  ).toUpperCase();

  const suggestedLang = cfCountry === 'ID' ? 'id' : 'en';

  return NextResponse.json({
    country: cfCountry,
    suggestedLang,
  });
}
