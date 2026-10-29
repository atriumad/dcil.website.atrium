const hits = new Map<string, number[]>();

/** Best-effort in-memory limiter (per server instance). Enough to blunt a casual spam burst; use a shared store if abuse shows up. */
export function tooManyRequests(key: string, limit = 5, windowMs = 10 * 60 * 1000): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(key, recent);
  return recent.length > limit;
}
