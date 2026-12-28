import { NextRequest, NextResponse } from 'next/server';
import { getD1, sha256Hex } from '@/lib/d1';

/**
 * Optional API key guard for Public API endpoints with weighted credit cost.
 * - If no `x-api-key` header is present on legacy internal routes, allows internal UI calls.
 * - Pass `requireKey: true` for `/api/v1/*` endpoints (or allow internal testing without key? Better: validate whenever present).
 */
export async function validateApiKeyIfPresent(
  req: NextRequest,
  cost = 1
): Promise<{ ok: true; keyId?: string } | { ok: false; response: NextResponse }> {
  const rawKey = req.headers.get('x-api-key')?.trim();
  if (!rawKey) return { ok: true };

  const db = await getD1();
  if (!db) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'API key validation unavailable (D1 not bound).' },
        { status: 503 }
      ),
    };
  }

  try {
    const keyHash = await sha256Hex(rawKey);
    const row = await db
      .prepare(
        'SELECT id, quota_limit, quota_used, active FROM api_keys WHERE key_hash = ?'
      )
      .bind(keyHash)
      .first<{
        id: string;
        quota_limit: number;
        quota_used: number;
        active: number;
      }>();

    if (!row || !row.active) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: 'Invalid or revoked API key.' },
          { status: 401 }
        ),
      };
    }

    if (row.quota_used + cost > row.quota_limit) {
      return {
        ok: false,
        response: NextResponse.json(
          {
            error: 'Insufficient API credits.',
            creditsRequired: cost,
            creditsRemaining: Math.max(0, row.quota_limit - row.quota_used),
          },
          { status: 429 }
        ),
      };
    }

    await db
      .prepare('UPDATE api_keys SET quota_used = quota_used + ? WHERE id = ?')
      .bind(cost, row.id)
      .run();

    return { ok: true, keyId: row.id };
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: 'API key check failed.' }, { status: 500 }),
    };
  }
}
