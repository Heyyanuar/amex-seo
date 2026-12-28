import { NextRequest, NextResponse } from 'next/server';
import { generateApiKey, getD1, sha256Hex } from '@/lib/d1';

export interface ApiKeyRecord {
  id: string;
  name: string;
  keyPrefix: string;
  plan: string;
  quotaLimit: number;
  quotaUsed: number;
  active: boolean;
  createdAt: string;
}

const memKeys = globalThis as unknown as { __amexApiKeys?: (ApiKeyRecord & { keyHash: string })[] };
if (!memKeys.__amexApiKeys) memKeys.__amexApiKeys = [];

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const ownerEmail = (searchParams.get('ownerEmail') || '').trim().toLowerCase();
  const db = await getD1();
  if (db) {
    try {
      const stmt = ownerEmail
        ? db
            .prepare(
              'SELECT id, name, key_prefix, plan, quota_limit, quota_used, active, created_at FROM api_keys WHERE owner_email = ? ORDER BY created_at DESC'
            )
            .bind(ownerEmail)
        : db.prepare(
            'SELECT id, name, key_prefix, plan, quota_limit, quota_used, active, created_at FROM api_keys ORDER BY created_at DESC'
          );
      const { results } = await stmt.all<{
          id: string;
          name: string;
          key_prefix: string;
          plan: string;
          quota_limit: number;
          quota_used: number;
          active: number;
          created_at: string;
        }>();
      return NextResponse.json({
        storage: 'd1',
        keys: (results || []).map((r) => ({
          id: r.id,
          name: r.name,
          keyPrefix: r.key_prefix,
          plan: r.plan,
          quotaLimit: r.quota_limit,
          quotaUsed: r.quota_used,
          active: Boolean(r.active),
          createdAt: r.created_at,
        })),
      });
    } catch {}
  }

  return NextResponse.json({
    storage: 'memory',
    keys: memKeys.__amexApiKeys!.map(({ keyHash: _unused, ...rest }) => {
      void _unused;
      return rest;
    }),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body?.name || '').trim();
    const ownerEmail = body?.ownerEmail ? String(body.ownerEmail).trim().toLowerCase() : null;
    const plan = body?.plan === 'pro' ? 'pro' : body?.plan === 'agency' ? 'agency' : 'free';
    const quotaLimit = plan === 'agency' ? 100000 : plan === 'pro' ? 10000 : 1000;

    if (!name) {
      return NextResponse.json({ error: 'API key name is required' }, { status: 400 });
    }

    const { rawKey, prefix } = generateApiKey();
    const keyHash = await sha256Hex(rawKey);
    const id = `key_${Date.now()}_${Math.floor(Math.random() * 900 + 100)}`;
    const createdAt = new Date().toISOString();

    const db = await getD1();
    let storage: 'd1' | 'memory' = 'memory';

    if (db) {
      try {
        await db
          .prepare(
            'INSERT INTO api_keys (id, name, key_prefix, key_hash, plan, quota_limit, quota_used, active, owner_email, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, 1, ?, ?)'
          )
          .bind(id, name, prefix, keyHash, plan, quotaLimit, ownerEmail, createdAt)
          .run();
        storage = 'd1';
      } catch {}
    }

    if (storage === 'memory') {
      memKeys.__amexApiKeys!.unshift({
        id,
        name,
        keyPrefix: prefix,
        keyHash,
        plan,
        quotaLimit,
        quotaUsed: 0,
        active: true,
        createdAt,
      });
    }

    return NextResponse.json(
      {
        storage,
        rawKey,
        key: {
          id,
          name,
          keyPrefix: prefix,
          plan,
          quotaLimit,
          quotaUsed: 0,
          active: true,
          createdAt,
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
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
    try {
      await db.prepare('DELETE FROM api_keys WHERE id = ?').bind(id).run();
      return NextResponse.json({ ok: true, storage: 'd1' });
    } catch {}
  }

  memKeys.__amexApiKeys = memKeys.__amexApiKeys!.filter((k) => k.id !== id);
  return NextResponse.json({ ok: true, storage: 'memory' });
}
