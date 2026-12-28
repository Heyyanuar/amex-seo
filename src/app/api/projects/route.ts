import { NextRequest, NextResponse } from 'next/server';
import { addProject, getProjects } from '@/lib/seo-engine';

export async function GET() {
  return NextResponse.json({ projects: getProjects() });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  if (!body?.name || !body?.domain) {
    return NextResponse.json({ error: 'Name and domain are required' }, { status: 400 });
  }
  const project = addProject({
    name: body.name,
    domain: body.domain,
    country: body.country,
    industry: body.industry,
  });
  return NextResponse.json({ project }, { status: 201 });
}
