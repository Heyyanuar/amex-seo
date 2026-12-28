import { NextRequest, NextResponse } from 'next/server';
import { getD1 } from '@/lib/d1';
import type { RankEntry, RankTrackerResponse } from '@/lib/types';

async function buildRealRankResponse(projectId: string): Promise<RankTrackerResponse> {
  const db = await getD1();
  let rows: { id: string; keyword: string; target_url: string; created_at: string }[] = [];

  if (db && projectId && projectId !== 'default') {
    try {
      const res = await db
        .prepare(
          'SELECT id, keyword, target_url, created_at FROM tracked_keywords WHERE project_id = ? ORDER BY created_at DESC'
        )
        .bind(projectId)
        .all<{ id: string; keyword: string; target_url: string; created_at: string }>();
      rows = res.results || [];
    } catch {}
  }

  const keywords: RankEntry[] = rows.map((r) => ({
    id: r.id,
    keyword: r.keyword,
    targetUrl: r.target_url || '/',
    rankingUrl: r.target_url || '/',
    positionDesktop: 0,
    previousDesktop: 0,
    positionMobile: 0,
    previousMobile: 0,
    volume: 0,
    trafficEst: 0,
    kd: 0,
    serpFeatures: [],
    hasAiOverview: false,
    ownsSnippet: false,
    cannibalized: false,
    intent: 'informational',
  }));

  return {
    projectId,
    summary: {
      avgPosition: 0,
      avgPositionDelta: 0,
      shareOfVoice: 0,
      shareOfVoiceDelta: 0,
      trafficEst: 0,
      trafficValueUsd: 0,
      cannibalizedCount: 0,
      aiOverviewCount: 0,
    },
    distribution: [
      { bucket: '#1–3', count: 0, color: '#0071e3' },
      { bucket: '#4–10', count: 0, color: '#34c759' },
      { bucket: '#11–20', count: 0, color: '#ff9f0a' },
      { bucket: '#21–50', count: 0, color: '#af52de' },
      { bucket: '#51–100', count: 0, color: '#8e8e93' },
    ],
    history: [],
    keywords,
    competitors: [],
  };
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get('projectId') || 'default';
  return NextResponse.json(await buildRealRankResponse(projectId));
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const projectId = String(body?.projectId || '').trim();
    const keyword = String(body?.keyword || '').trim().toLowerCase();
    const targetUrl = String(body?.targetUrl || '/').trim() || '/';

    if (!keyword) {
      return NextResponse.json({ error: 'Keyword is required' }, { status: 400 });
    }
    if (!projectId || projectId === 'default') {
      return NextResponse.json({ error: 'Tambahkan proyek terlebih dahulu.' }, { status: 400 });
    }

    const db = await getD1();
    if (!db) {
      return NextResponse.json({ error: 'Database D1 belum tersedia.' }, { status: 503 });
    }

    const id = `rk-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`;
    await db
      .prepare('INSERT INTO tracked_keywords (id, project_id, keyword, target_url, created_at) VALUES (?, ?, ?, ?, ?)')
      .bind(id, projectId, keyword, targetUrl, new Date().toISOString())
      .run();

    const data = await buildRealRankResponse(projectId);
    return NextResponse.json({ data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to add keyword' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get('projectId') || 'default';
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'id is required' }, { status: 400 });
  }
  const db = await getD1();
  if (db) {
    await db.prepare('DELETE FROM tracked_keywords WHERE id = ?').bind(id).run();
  }
  return NextResponse.json({ data: await buildRealRankResponse(projectId) });
}
