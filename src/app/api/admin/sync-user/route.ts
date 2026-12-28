import { NextRequest, NextResponse } from 'next/server';
import { getD1 } from '@/lib/d1';
import { isSuperadminEmail } from '@/lib/admin';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const uid = String(body?.uid || '').trim();
    const email = String(body?.email || '').trim().toLowerCase();
    const displayName = String(body?.displayName || email.split('@')[0] || 'User').trim();
    if (!uid || !email) {
      return NextResponse.json({ error: 'uid and email are required' }, { status: 400 });
    }
    const role = isSuperadminEmail(email) ? 'superadmin' : 'user';
    const now = new Date().toISOString();

    const db = await getD1();
    if (db) {
      await db
        .prepare(
          `INSERT INTO users (uid, email, display_name, role, created_at, last_login_at)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(uid) DO UPDATE SET
             email = excluded.email,
             display_name = excluded.display_name,
             role = excluded.role,
             last_login_at = excluded.last_login_at`
        )
        .bind(uid, email, displayName, role, now, now)
        .run();
      return NextResponse.json({ ok: true, role, storage: 'd1' });
    }

    return NextResponse.json({ ok: true, role, storage: 'memory' });
  } catch {
    return NextResponse.json({ error: 'Failed to sync user' }, { status: 500 });
  }
}
