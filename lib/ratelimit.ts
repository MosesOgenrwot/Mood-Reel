const hits = new Map<string, { n: number; t: number }>();
/** Simple in-memory limiter per IP and bucket. Use a shared store (Upstash Redis) for strict limits across instances. */
export function limited(req: Request, bucket: string, max: number, windowMs = 60_000): boolean {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local", key = `${bucket}:${ip}`, now = Date.now(), h = hits.get(key);
  if (!h || now - h.t > windowMs) { hits.set(key, { n: 1, t: now }); return false; }
  return ++h.n > max;
}
