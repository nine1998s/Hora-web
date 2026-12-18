/**
 * Lightweight in-memory sliding-window rate limiter for single-instance / dev servers.
 * For multi-instance production deployments, replace with Redis (e.g., Upstash).
 */
interface Bucket {
  timestamps: number[];
}

const buckets = new Map<string, Bucket>();

export function checkRateLimit(
  key: string,
  options: { limit: number; windowMs: number }
): { allowed: boolean; remaining: number; resetAt: number } {
  const now = Date.now();
  const windowStart = now - options.windowMs;
  const bucket = buckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => t > windowStart);

  if (bucket.timestamps.length >= options.limit) {
    buckets.set(key, bucket);
    return {
      allowed: false,
      remaining: 0,
      resetAt: bucket.timestamps[0] + options.windowMs,
    };
  }

  bucket.timestamps.push(now);
  buckets.set(key, bucket);
  return {
    allowed: true,
    remaining: options.limit - bucket.timestamps.length,
    resetAt: now + options.windowMs,
  };
}

export function resetRateLimitsForTest() {
  buckets.clear();
}
