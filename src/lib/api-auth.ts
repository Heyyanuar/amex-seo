import { NextRequest, NextResponse } from 'next/server';
import { getD1, sha256Hex } from '@/lib/d1';

/**
 * Optional API key guard for Public API endpoints.
 * - If no `x-api-key` header is present, allows internal web dashboard calls.
 * - If `x-api-key` IS present, verifies SHA-256 hash against Cloudflare D1 `api_keys`,
 *   checks active status & monthly quota, and increments `quota_used`.
 */
export async function validateApiKeyIfPresent(
  req: NextRequest
): Promise<{ ok: true } | { ok: false; response: NextResponse }> {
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

    if (row.quota_used >= row.quota_limit) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: 'API key monthly quota exceeded.', quotaLimit: row.quota_limit },
          { status: 429 }
        ),
      };
    }

    await db
      .prepare('UPDATE api_keys SET quota_used = quota_used + 1 WHERE id = ?')
      .bind(row.id)
      .run();

    return { ok: true };
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: 'API key check failed.' }, { status: 500 }),
    };
  }
}
