export async function getGscCredentials() {
  let clientId = process.env.GOOGLE_CLIENT_ID || '';
  let clientSecret = process.env.GOOGLE_CLIENT_SECRET || '';

  if (!clientId || !clientSecret) {
    try {
      const mod = (await import('cloudflare:workers')) as {
        env?: { GOOGLE_CLIENT_ID?: string; GOOGLE_CLIENT_SECRET?: string };
      };
      clientId = (mod?.env?.GOOGLE_CLIENT_ID || '').trim();
      clientSecret = (mod?.env?.GOOGLE_CLIENT_SECRET || '').trim();
    } catch {}
  }

  return {
    clientId: clientId.trim(),
    clientSecret: clientSecret.trim(),
  };
}

export async function refreshGscToken(refreshToken: string) {
  const { clientId, clientSecret } = await getGscCredentials();
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  });
  if (!res.ok) return null;
  return (await res.json()) as { access_token?: string; expires_in?: number };
}
