import { NextRequest, NextResponse } from 'next/server';
import { getD1 } from '@/lib/d1';
import { getGscCredentials } from '@/lib/gsc';

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const rawState = url.searchParams.get('state') || '';
  const origin = url.origin;

  if (!code) {
    return NextResponse.redirect(`${origin}/rank-tracker?gsc=error`);
  }

  let userEmail = '';
  try {
    const parsed = JSON.parse(decodeURIComponent(rawState)) as { email?: string };
    userEmail = (parsed.email || '').trim().toLowerCase();
  } catch {}

  const { clientId, clientSecret } = await getGscCredentials();
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${origin}/rank-tracker?gsc=missing_keys`);
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${origin}/api/gsc/callback`,
        grant_type: 'authorization_code',
      }),
    });
    const tokenJson = (await tokenRes.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
    };

    if (!tokenRes.ok || !tokenJson.access_token) {
      return NextResponse.redirect(`${origin}/rank-tracker?gsc=token_error`);
    }

    const expiresAt = Date.now() + Number(tokenJson.expires_in || 3600) * 1000;
    const now = new Date().toISOString();

    const db = await getD1();
    if (db && userEmail) {
      await db
        .prepare(
          `INSERT INTO gsc_tokens (user_email, access_token, refresh_token, expires_at, updated_at)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(user_email) DO UPDATE SET
             access_token = excluded.access_token,
             refresh_token = COALESCE(excluded.refresh_token, gsc_tokens.refresh_token),
             expires_at = excluded.expires_at,
             updated_at = excluded.updated_at`
        )
        .bind(userEmail, tokenJson.access_token, tokenJson.refresh_token || null, expiresAt, now)
        .run();
    }

    return NextResponse.redirect(`${origin}/rank-tracker?gsc=connected`);
  } catch {
    return NextResponse.redirect(`${origin}/rank-tracker?gsc=error`);
  }
}
