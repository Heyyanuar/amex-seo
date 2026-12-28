import { NextRequest, NextResponse } from 'next/server';
import { getD1 } from '@/lib/d1';
import { isSuperadminEmail } from '@/lib/admin';

export async function GET(req: NextRequest) {
  const email = req.headers.get('x-user-email');
  if (!isSuperadminEmail(email)) {
    return NextResponse.json({ error: 'Forbidden: Superadmin access only' }, { status: 403 });
  }

  const db = await getD1();
  if (!db) {
    return NextResponse.json({
      storage: 'memory',
      stats: { totalUsers: 0, totalToolUses: 0, totalLiveAudits: 0, totalKeywordSearches: 0 },
      users: [],
      usage: [],
      audits: [],
    });
  }

  const [usersRes, usageRes, auditsRes] = await Promise.all([
    db
      .prepare('SELECT uid, email, display_name, role, plan, created_at, last_login_at FROM users ORDER BY last_login_at DESC LIMIT 200')
      .all<{
        uid: string;
        email: string;
        display_name: string;
        role: string;
        plan: string;
        created_at: string;
        last_login_at: string;
      }>(),
    db
      .prepare('SELECT id, tool, target, user_email, locale, created_at FROM tool_usage ORDER BY created_at DESC LIMIT 100')
      .all<{
        id: number;
        tool: string;
        target: string;
        user_email: string;
        locale: string | null;
        created_at: string;
      }>(),
    db
      .prepare('SELECT id, url, status, ttfb_ms, health_score, issues_count, crawled_at FROM audit_history ORDER BY crawled_at DESC LIMIT 50')
      .all<{
        id: number;
        url: string;
        status: number;
        ttfb_ms: number;
        health_score: number;
        issues_count: number;
        crawled_at: string;
      }>(),
  ]);

  const users = usersRes.results || [];
  const usage = usageRes.results || [];
  const audits = auditsRes.results || [];

  return NextResponse.json({
    storage: 'd1',
    stats: {
      totalUsers: users.length,
      totalToolUses: usage.length,
      totalLiveAudits: audits.length,
      totalKeywordSearches: usage.filter((u) => u.tool === 'keyword_explorer').length,
    },
    users,
    usage,
    audits,
  });
}
