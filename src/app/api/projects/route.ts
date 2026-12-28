import { NextRequest, NextResponse } from 'next/server';
import { getD1 } from '@/lib/d1';
import { isSuperadminEmail } from '@/lib/admin';
import { getPlanLimits } from '@/lib/plans';
import type { Project } from '@/lib/types';

export async function GET() {
  const db = await getD1();
  if (!db) {
    return NextResponse.json({ projects: [] });
  }

  try {
    const [projRes, kwRes, auditRes] = await Promise.all([
      db
        .prepare('SELECT id, name, domain, country, industry, created_at FROM projects ORDER BY created_at DESC')
        .all<{
          id: string;
          name: string;
          domain: string;
          country: string;
          industry: string;
          created_at: string;
        }>(),
      db
        .prepare('SELECT project_id, COUNT(*) as cnt FROM tracked_keywords GROUP BY project_id')
        .all<{ project_id: string; cnt: number }>(),
      db
        .prepare('SELECT url, health_score FROM audit_history ORDER BY crawled_at DESC LIMIT 100')
        .all<{ url: string; health_score: number }>(),
    ]);

    const kwCount = new Map<string, number>();
    for (const r of kwRes.results || []) kwCount.set(r.project_id, Number(r.cnt || 0));

    const projects: Project[] = (projRes.results || []).map((p) => {
      const matchedAudit = (auditRes.results || []).find((a) =>
        a.url.toLowerCase().includes(p.domain.toLowerCase())
      );
      return {
        id: p.id,
        name: p.name,
        domain: p.domain,
        country: p.country || 'Indonesia',
        industry: p.industry || 'Website',
        healthScore: matchedAudit ? matchedAudit.health_score : 0,
        monthlyVisits: 0,
        trackedKeywords: kwCount.get(p.id) || 0,
        shareOfVoice: 0,
        createdAt: p.created_at,
      };
    });

    return NextResponse.json({ projects });
  } catch {
    return NextResponse.json({ projects: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body?.name || '').trim();
    const rawDomain = String(body?.domain || '').trim();
    const domain = rawDomain.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').toLowerCase();
    const country = String(body?.country || 'Indonesia').trim();
    const industry = String(body?.industry || 'Website').trim();
    const ownerEmail = body?.ownerEmail ? String(body.ownerEmail).trim().toLowerCase() : null;

    if (!name || !domain) {
      return NextResponse.json({ error: 'Nama proyek dan domain wajib diisi.' }, { status: 400 });
    }

    const id = `proj-${domain.replace(/[^a-z0-9]/gi, '')}-${Date.now().toString(36)}`;
    const createdAt = new Date().toISOString();

    const db = await getD1();
    if (!db) {
      return NextResponse.json({ error: 'Database D1 belum tersedia.' }, { status: 503 });
    }

    // Enforce plan-based project limit (Superadmin bypasses limits)
    if (ownerEmail && !isSuperadminEmail(ownerEmail)) {
      const [userRow, countRow] = await Promise.all([
        db.prepare('SELECT plan FROM users WHERE email = ?').bind(ownerEmail).first<{ plan: string }>(),
        db
          .prepare('SELECT COUNT(*) as cnt FROM projects WHERE owner_email = ?')
          .bind(ownerEmail)
          .first<{ cnt: number }>(),
      ]);
      const plan = userRow?.plan || 'free';
      const limits = getPlanLimits(plan);
      const currentCount = Number(countRow?.cnt || 0);
      if (currentCount >= limits.maxProjects) {
        return NextResponse.json(
          {
            error: `Batas ${limits.maxProjects} proyek untuk paket ${plan.toUpperCase()} telah tercapai. Upgrade ke Pro atau Agency untuk menambah lebih banyak proyek.`,
            code: 'LIMIT_REACHED',
            plan,
            limit: limits.maxProjects,
          },
          { status: 403 }
        );
      }
    }

    await db
      .prepare(
        'INSERT INTO projects (id, name, domain, country, industry, owner_email, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      )
      .bind(id, name, domain, country, industry, ownerEmail, createdAt)
      .run();

    const project: Project = {
      id,
      name,
      domain,
      country,
      industry,
      healthScore: 0,
      monthlyVisits: 0,
      trackedKeywords: 0,
      shareOfVoice: 0,
      createdAt,
    };

    return NextResponse.json({ project }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal menambah proyek.' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'id is required' }, { status: 400 });
  }
  const db = await getD1();
  if (db) {
    await db.prepare('DELETE FROM projects WHERE id = ?').bind(id).run();
    await db.prepare('DELETE FROM tracked_keywords WHERE project_id = ?').bind(id).run();
  }
  return NextResponse.json({ ok: true });
}
