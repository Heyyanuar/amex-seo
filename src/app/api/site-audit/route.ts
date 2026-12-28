import { NextRequest, NextResponse } from 'next/server';
import { getSiteAudit, recrawlSite, toggleSiteIssue } from '@/lib/seo-engine';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get('projectId') || 'proj-kasirku';
  return NextResponse.json(getSiteAudit(projectId));
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const projectId = body?.projectId || 'proj-kasirku';
  if (body?.action === 'recrawl') {
    return NextResponse.json(recrawlSite(projectId));
  }
  if (!body?.issueId || typeof body?.fixed !== 'boolean') {
    return NextResponse.json({ error: 'issueId and fixed boolean are required' }, { status: 400 });
  }
  return NextResponse.json(toggleSiteIssue(projectId, body.issueId, body.fixed));
}
