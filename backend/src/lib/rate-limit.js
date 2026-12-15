import { ResponseError } from "../error/response-error.js";

// Pembatas per kunci (biasanya IP), jendela tetap, disimpan di memori proses. Cocok untuk satu server yang hidup
// terus (kondisimu); kalau nanti lebih dari satu instance, batasnya berlaku per instance (batas per akun di DB tetap
// berlaku global). Butuh `app.set("trust proxy", 1)` di belakang proxy Next, kalau tidak semua klien terlihat satu IP.
export function createRateLimiter({ limit, windowMs, maxKeys = 10_000, now = () => Date.now() }) {
  const hits = new Map(); // key -> { count, resetAt }

  function purge(t) {
    for (const [k, v] of hits) if (v.resetAt <= t) hits.delete(k);
  }

  return {
    // { allowed, retryAfterMs }
    hit(key) {
      const t = now();
      let e = hits.get(key);
      if (!e || e.resetAt <= t) {
        if (hits.size >= maxKeys) {
          purge(t);
          // masih penuh (serangan banyak IP): buang yang paling lama, memori tidak boleh tumbuh tanpa batas
          while (hits.size >= maxKeys) hits.delete(hits.keys().next().value);
        }
        e = { count: 0, resetAt: t + windowMs };
        hits.set(key, e);
      }
      e.count += 1;
      return e.count > limit ? { allowed: false, retryAfterMs: e.resetAt - t } : { allowed: true, retryAfterMs: 0 };
    },
    size: () => hits.size,
  };
}

export function rateLimit(opts) {
  const limiter = createRateLimiter(opts);
  const keyOf = opts.key ?? ((req) => req.ip);
  return (req, res, next) => {
    const r = limiter.hit(String(keyOf(req)));
    if (r.allowed) return next();
    res.set("Retry-After", String(Math.max(1, Math.ceil(r.retryAfterMs / 1000))));
    next(new ResponseError(429, "TOO_MANY_REQUESTS"));
  };
}
