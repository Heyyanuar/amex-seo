import { NextRequest, NextResponse } from 'next/server';
import { getWebAnalytics } from '@/lib/seo-engine';
import type { TimeRange } from '@/lib/types';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get('projectId') || 'proj-kasirku';
  const range = (searchParams.get('range') || '30d') as TimeRange;

  const data = getWebAnalytics(projectId, range);
  return NextResponse.json(data);
}
