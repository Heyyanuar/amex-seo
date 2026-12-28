import { NextRequest, NextResponse } from 'next/server';
import { getD1 } from '@/lib/d1';

export interface AlertRow {
  id: string;
  domain: string;
  severity: 'error' | 'warning' | 'info' | 'success';
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export async function GET() {
  const db = await getD1();
  if (!db) {
    return NextResponse.json({ unread: 0, alerts: [] });
  }

  try {
    const res = await db
      .prepare('SELECT id, domain, severity, title, message, is_read, created_at FROM alerts ORDER BY created_at DESC LIMIT 30')
      .all<{
        id: string;
        domain: string;
        severity: 'error' | 'warning' | 'info' | 'success';
        title: string;
        message: string;
        is_read: number;
        created_at: string;
      }>();

    const alerts: AlertRow[] = (res.results || []).map((r) => ({
      id: r.id,
      domain: r.domain,
      severity: r.severity,
      title: r.title,
      message: r.message,
      isRead: Boolean(r.is_read),
      createdAt: r.created_at,
    }));

    return NextResponse.json({
      unread: alerts.filter((a) => !a.isRead).length,
      alerts,
    });
  } catch {
    return NextResponse.json({ unread: 0, alerts: [] });
  }
}

export async function PATCH(req: NextRequest) {
  const db = await getD1();
  if (!db) {
    return NextResponse.json({ ok: true });
  }
  try {
    const body = await req.json();
    if (body?.markAll) {
      await db.prepare('UPDATE alerts SET is_read = 1 WHERE is_read = 0').run();
    } else if (body?.id) {
      await db.prepare('UPDATE alerts SET is_read = 1 WHERE id = ?').bind(String(body.id)).run();
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Failed to update alert' }, { status: 400 });
  }
}
