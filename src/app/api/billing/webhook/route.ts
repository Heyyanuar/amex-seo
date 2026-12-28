import { NextRequest, NextResponse } from 'next/server';
import { getD1 } from '@/lib/d1';

async function getServerKey(): Promise<string> {
  if (process.env.MIDTRANS_SERVER_KEY) return process.env.MIDTRANS_SERVER_KEY.trim();
  try {
    const mod = (await import('cloudflare:workers')) as {
      env?: { MIDTRANS_SERVER_KEY?: string };
    };
    return (mod?.env?.MIDTRANS_SERVER_KEY || '').trim();
  } catch {
    return '';
  }
}

async function sha512Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-512', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const orderId = String(body?.order_id || '');
    const statusCode = String(body?.status_code || '');
    const grossAmount = String(body?.gross_amount || '');
    const signatureKey = String(body?.signature_key || '');
    const txStatus = String(body?.transaction_status || '');
    const fraudStatus = String(body?.fraud_status || '');

    // Ignore transactions belonging to other apps (e.g. Kasio POS) on the same Midtrans account
    if (!orderId.startsWith('AMEX-')) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const serverKey = await getServerKey();
    if (!serverKey) {
      return NextResponse.json({ error: 'MIDTRANS_SERVER_KEY missing' }, { status: 500 });
    }

    const expected = await sha512Hex(`${orderId}${statusCode}${grossAmount}${serverKey}`);
    if (signatureKey !== expected) {
      return NextResponse.json({ error: 'Invalid signature_key' }, { status: 403 });
    }

    const isPaid =
      txStatus === 'settlement' || (txStatus === 'capture' && fraudStatus !== 'challenge');
    const normalizedStatus = isPaid
      ? 'paid'
      : txStatus === 'expire' || txStatus === 'cancel' || txStatus === 'deny'
      ? 'failed'
      : 'pending';

    const now = new Date().toISOString();
    const db = await getD1();
    if (db) {
      const tx = await db
        .prepare('SELECT user_email, plan, status FROM transactions WHERE order_id = ?')
        .bind(orderId)
        .first<{ user_email: string; plan: string; status: string }>();

      const wasPaid = tx?.status === 'paid';

      await db
        .prepare('UPDATE transactions SET status = ?, updated_at = ? WHERE order_id = ?')
        .bind(normalizedStatus, now, orderId)
        .run();

      if (isPaid && !wasPaid && tx?.user_email && tx?.plan) {
        if (tx.plan === 'credits5k') {
          await db
            .prepare('UPDATE users SET api_credits = COALESCE(api_credits, 0) + 5000 WHERE email = ?')
            .bind(tx.user_email)
            .run();
          await db
            .prepare('UPDATE api_keys SET quota_limit = quota_limit + 5000 WHERE owner_email = ? AND active = 1')
            .bind(tx.user_email)
            .run();
        } else {
          await db
            .prepare('UPDATE users SET plan = ? WHERE email = ?')
            .bind(tx.plan, tx.user_email)
            .run();
        }
      }
    }

    return NextResponse.json({ ok: true, orderId, status: normalizedStatus });
  } catch {
    return NextResponse.json({ error: 'Webhook error' }, { status: 400 });
  }
}
