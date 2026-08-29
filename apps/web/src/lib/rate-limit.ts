/**
 * In-memory sliding-window rate limiter.
 *
 * Extracted from the three copy-pasted implementations in:
 *   - api/auth/login/route.ts
 *   - api/auth/register/route.ts
 *   - api/auth/forgot-password/route.ts
 *
 * NOTE: This store is process-local, so it resets on restart and won't
 * enforce limits across multiple Node instances. Acceptable for the current
 * single-instance deployment; upgrade to a Redis-backed store before
 * horizontal scaling.
 */

interface RateLimitRecord {
  count: number;
  expiresAt: number;
}

const store = new Map<string, RateLimitRecord>();

/**
 * Returns `true` if the request is allowed, `false` if the caller should
 * receive a 429 response.
 *
 * @param key       Unique key (e.g. IP address, or `${route}:${ip}`)
 * @param maxHits   Maximum allowed requests in the window
 * @param windowMs  Window duration in milliseconds (default: 15 minutes)
 */
export function checkRateLimit(
  key: string,
  maxHits: number,
  windowMs = 15 * 60 * 1000,
): boolean {
  const now = Date.now();
  const record = store.get(key);

  if (!record || record.expiresAt < now) {
    store.set(key, { count: 1, expiresAt: now + windowMs });
    return true;
  }

  if (record.count >= maxHits) return false;

  record.count++;
  return true;
}
