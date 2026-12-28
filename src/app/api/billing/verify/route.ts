import { NextRequest, NextResponse } from 'next/server';
import { getD1 } from '@/lib/d1';

async function getMidtransConfig() {
  let serverKey = process.env.MIDTRANS_SERVER_KEY || '';
  let isProd = process.env.MIDTRANS_IS_PRODUCTION === 'true';

  if (!serverKey) {
    try {
      const mod = (await import('cloudflare:workers')) as {
        env?: { MIDTRANS_SERVER_KEY?: string; MIDTRANS_IS_PRODUCTION?: string };
      };
      serverKey = (mod?.env?.MIDTRANS_SERVER_KEY || '').trim();
      isProd = (mod?.env?.MIDTRANS_IS_PRODUCTION || '').trim() === 'true';
    } catch {}
  }

  const apiBase = isProd ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com';
  return { serverKey: serverKey.trim(), isProd, apiBase };
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const orderId = (searchParams.get('orderId') || '').trim();
    if (!orderId || !orderId.startsWith('AMEX-')) {
      return NextResponse.json({ error: 'Valid AMEX orderId is required' }, { status: 400 });
    }

    const { serverKey, apiBase } = await getMidtransConfig();
    if (!serverKey) {
      return NextResponse.json({ error: 'MIDTRANS_SERVER_KEY missing' }, { status: 503 });
    }

    const res = await fetch(`${apiBase}/v2/${encodeURIComponent(orderId)}/status`, {
      headers: {
        Authorization: 'Basic ' + btoa(`${serverKey}:`),
        Accept: 'application/json',
      },
    });
    const json = (await res.json()) as {
      transaction_status?: string;
      fraud_status?: string;
      gross_amount?: string;
      payment_type?: string;
      status_code?: string;
      status_message?: string;
    };

    const txStatus = json.transaction_status || '';
    const isPaid =
      txStatus === 'settlement' || (txStatus === 'capture' && json.fraud_status !== 'challenge');
    const normalizedStatus = isPaid
      ? 'paid'
      : txStatus === 'expire' || txStatus === 'cancel' || txStatus === 'deny'
      ? 'failed'
      : 'pending';

    const db = await getD1();
    if (db) {
      const tx = await db
        .prepare('SELECT user_email, plan, status FROM transactions WHERE order_id = ?')
        .bind(orderId)
        .first<{ user_email: string; plan: string; status: string }>();

      const wasPaid = tx?.status === 'paid';

      await db
        .prepare('UPDATE transactions SET status = ?, updated_at = ? WHERE order_id = ?')
        .bind(normalizedStatus, new Date().toISOString(), orderId)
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

    return NextResponse.json({
      orderId,
      status: normalizedStatus,
      midtransStatus: txStatus,
      paymentType: json.payment_type || null,
      grossAmount: json.gross_amount || null,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Verification failed' },
      { status: 500 }
    );
  }
}
