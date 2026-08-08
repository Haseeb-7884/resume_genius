// Minimal in-memory rate limiter — used to bound how often the anonymous,
// no-login-required ATS Score analyze route can trigger an AI call from a
// single visitor (see /api/ats-score/analyze). Deliberately simple: a
// plain Map, no Redis/external store.
//
// Known limitation, worth it for a v1: this resets on server restart and
// doesn't share state across multiple server instances, so it's a soft
// speed bump against casual abuse, not a hard guarantee. Fine while the
// product is still in testing; revisit with a shared store (Redis, or a
// Mongo collection with a TTL index) before this needs to hold under real
// public traffic.

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

// Called periodically (on each check) rather than on a timer — avoids
// keeping a setInterval alive across serverless invocations.
function sweepExpired(now: number) {
  if (buckets.size < 500) return; // only bother once it's actually grown
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

// Returns true if the request is allowed, false if it should be rejected.
export function checkRateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  sweepExpired(now);

  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (existing.count >= limit) return false;
  existing.count += 1;
  return true;
}

// Best-effort caller IP from standard proxy headers — Next.js's NextRequest
// no longer exposes `.ip` directly, so this is the portable way to get it.
export function getClientIp(req: { headers: { get(name: string): string | null } }): string {
  const forwardedFor = req.headers.get('x-forwarded-for');
  if (forwardedFor) return forwardedFor.split(',')[0].trim();
  return req.headers.get('x-real-ip') || 'unknown';
}
