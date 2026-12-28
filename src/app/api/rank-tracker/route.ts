import { NextRequest, NextResponse } from 'next/server';
import { addTrackedKeyword, getRankTracker, removeTrackedKeyword } from '@/lib/seo-engine';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get('projectId') || 'proj-kasirku';
  return NextResponse.json(getRankTracker(projectId));
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const projectId = body?.projectId || 'proj-kasirku';
  if (!body?.keyword) {
    return NextResponse.json({ error: 'Keyword is required' }, { status: 400 });
  }
  const entry = addTrackedKeyword(projectId, body.keyword, body.targetUrl || '/');
  return NextResponse.json({ entry, data: getRankTracker(projectId) }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get('projectId') || 'proj-kasirku';
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'id is required' }, { status: 400 });
  }
  removeTrackedKeyword(projectId, id);
  return NextResponse.json({ data: getRankTracker(projectId) });
}
