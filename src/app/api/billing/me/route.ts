import { NextRequest, NextResponse } from 'next/server';
import { getD1 } from '@/lib/d1';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const email = (searchParams.get('email') || '').trim().toLowerCase();

  if (!email) {
    return NextResponse.json({ plan: 'free', transactions: [] });
  }

  const db = await getD1();
  if (!db) {
    return NextResponse.json({ plan: 'free', transactions: [] });
  }

  try {
    const [userRow, txRes] = await Promise.all([
      db.prepare('SELECT plan, COALESCE(api_credits, 0) as api_credits FROM users WHERE email = ?').bind(email).first<{ plan: string; api_credits: number }>(),
      db
        .prepare(
          'SELECT order_id, plan, amount, status, redirect_url, created_at, updated_at FROM transactions WHERE user_email = ? ORDER BY created_at DESC LIMIT 30'
        )
        .bind(email)
        .all<{
          order_id: string;
          plan: string;
          amount: number;
          status: string;
          redirect_url: string | null;
          created_at: string;
          updated_at: string;
        }>(),
    ]);

    return NextResponse.json({
      plan: userRow?.plan || 'free',
      apiCredits: Number(userRow?.api_credits || 0),
      transactions: (txRes.results || []).map((t) => ({
        orderId: t.order_id,
        plan: t.plan,
        amount: t.amount,
        status: t.status,
        redirectUrl: t.redirect_url,
        createdAt: t.created_at,
        updatedAt: t.updated_at,
      })),
    });
  } catch {
    return NextResponse.json({ plan: 'free', transactions: [] });
  }
}
