import { NextRequest, NextResponse } from 'next/server';
import { getD1 } from '@/lib/d1';
import { getPlan } from '@/lib/plans';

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
  serverKey = serverKey.trim();

  const baseUrl = isProd
    ? 'https://app.midtrans.com/snap/v1/transactions'
    : 'https://app.sandbox.midtrans.com/snap/v1/transactions';

  return { serverKey, isProd, baseUrl };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const planId = String(body?.plan || 'pro');
    const userEmail = String(body?.userEmail || '').trim().toLowerCase();
    const userName = String(body?.userName || userEmail.split('@')[0] || 'Customer').trim();
    const userUid = String(body?.userUid || '').trim();

    const plan = getPlan(planId);
    if (!plan || plan.priceIdr <= 0) {
      return NextResponse.json({ error: 'Invalid paid plan' }, { status: 400 });
    }
    if (!userEmail) {
      return NextResponse.json({ error: 'userEmail is required' }, { status: 400 });
    }

    const { serverKey, isProd, baseUrl } = await getMidtransConfig();
    if (!serverKey) {
      return NextResponse.json(
        {
          error: 'MIDTRANS_SERVER_KEY belum dikonfigurasi di Cloudflare Worker Secrets.',
          configured: false,
        },
        { status: 503 }
      );
    }

    // Distinct prefix so AMEX SEO never collides with Kasio POS orders on the same Midtrans account
    const isCredits = planId === 'credits5k';
    const shortCode = planId === 'test' ? 'TST' : isCredits ? 'CRD' : plan.id === 'agency' ? 'AGY' : 'PRO';
    const storedPlan = isCredits ? 'credits5k' : plan.id;
    const orderId = `AMEX-${shortCode}-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`;

    const origin = new URL(req.url).origin;
    const webhookUrl = `${origin}/api/billing/webhook`;

    const authHeader = 'Basic ' + btoa(`${serverKey}:`);
    const snapRes = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
        Accept: 'application/json',
        // Override notification URL per transaction so Kasio POS webhook settings stay untouched
        'X-Override-Notification': webhookUrl,
      },
      body: JSON.stringify({
        transaction_details: {
          order_id: orderId,
          gross_amount: plan.priceIdr,
        },
        item_details: [
          {
            id: `amex-seo-${plan.id}`,
            price: plan.priceIdr,
            quantity: 1,
            name: isCredits
              ? `AMEX SEO ${plan.name}`
              : `AMEX SEO ${plan.name} (1 Bulan)`,
            merchant_name: 'PT KASIO KARYA BANGSA',
          },
        ],
        customer_details: {
          first_name: userName,
          email: userEmail,
        },
      }),
    });

    const snapJson = (await snapRes.json()) as {
      token?: string;
      redirect_url?: string;
      error_messages?: string[];
      status_message?: string;
      message?: string;
    };

    if (!snapRes.ok || !snapJson.redirect_url) {
      return NextResponse.json(
        {
          error:
            snapJson.error_messages?.join(', ') ||
            snapJson.status_message ||
            snapJson.message ||
            `Midtrans HTTP ${snapRes.status}`,
          midtransStatus: snapRes.status,
          mode: isProd ? 'production' : 'sandbox',
        },
        { status: 502 }
      );
    }

    const now = new Date().toISOString();
    const db = await getD1();
    if (db) {
      await db
        .prepare(
          `INSERT INTO transactions (order_id, user_uid, user_email, plan, amount, status, snap_token, redirect_url, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?)`
        )
        .bind(
          orderId,
          userUid || null,
          userEmail,
          storedPlan,
          plan.priceIdr,
          snapJson.token || null,
          snapJson.redirect_url,
          now,
          now
        )
        .run();
    }

    return NextResponse.json({
      orderId,
      mode: isProd ? 'production' : 'sandbox',
      token: snapJson.token,
      redirectUrl: snapJson.redirect_url,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create transaction' },
      { status: 500 }
    );
  }
}
