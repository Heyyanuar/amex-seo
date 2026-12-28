import { NextRequest, NextResponse } from 'next/server';
import { getD1 } from '@/lib/d1';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const tool = body?.tool === 'site_audit' ? 'site_audit' : 'keyword_explorer';
    const target = String(body?.target || '').trim().slice(0, 300);
    const userEmail = String(body?.userEmail || 'guest').trim().toLowerCase().slice(0, 120);
    const locale = String(body?.locale || 'id').slice(0, 10);

    if (!target) {
      return NextResponse.json({ error: 'target is required' }, { status: 400 });
    }

    const db = await getD1();
    if (db) {
      await db
        .prepare(
          'INSERT INTO tool_usage (tool, target, user_email, locale, created_at) VALUES (?, ?, ?, ?, ?)'
        )
        .bind(tool, target, userEmail, locale, new Date().toISOString())
        .run();
      return NextResponse.json({ ok: true, storage: 'd1' }, { status: 201 });
    }

    return NextResponse.json({ ok: true, storage: 'memory' }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to log tool usage' }, { status: 500 });
  }
}
