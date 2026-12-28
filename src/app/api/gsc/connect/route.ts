import { NextRequest, NextResponse } from 'next/server';
import { getGscCredentials } from '@/lib/gsc';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const email = (searchParams.get('email') || '').trim().toLowerCase();
  const { clientId } = await getGscCredentials();

  if (!clientId) {
    return NextResponse.json({ error: 'GOOGLE_CLIENT_ID belum dikonfigurasi.' }, { status: 503 });
  }

  const origin = new URL(req.url).origin;
  const redirectUri = `${origin}/api/gsc/callback`;
  const state = encodeURIComponent(JSON.stringify({ email }));

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'https://www.googleapis.com/auth/webmasters.readonly',
    access_type: 'offline',
    prompt: 'consent',
    state,
  });

  return NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
}
