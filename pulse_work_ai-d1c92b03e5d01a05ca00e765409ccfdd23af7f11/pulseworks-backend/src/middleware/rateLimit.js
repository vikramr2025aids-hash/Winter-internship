import { HttpError } from "./errors.js";

export function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 10, name = "Request" } = {}) {
  const requests = new Map();

  return (req, res, next) => {
    const now = Date.now();
    const key = req.user?._id?.toString() || req.ip || "unknown";
    const entry = requests.get(key);

    if (!entry || entry.resetAt <= now) {
      requests.set(key, { count: 1, resetAt: now + windowMs });
      res.setHeader("X-RateLimit-Limit", String(max));
      res.setHeader("X-RateLimit-Remaining", String(Math.max(0, max - 1)));
      res.setHeader("X-RateLimit-Reset", String(Math.ceil((now + windowMs) / 1000)));
      next();
      return;
    }

    entry.count += 1;
    const remaining = Math.max(0, max - entry.count);
    res.setHeader("X-RateLimit-Limit", String(max));
    res.setHeader("X-RateLimit-Remaining", String(remaining));
    res.setHeader("X-RateLimit-Reset", String(Math.ceil(entry.resetAt / 1000)));

    if (entry.count > max) {
      res.setHeader("Retry-After", String(Math.max(1, Math.ceil((entry.resetAt - now) / 1000))));
      next(new HttpError(429, `${name} rate limit exceeded. Try again later.`));
      return;
    }

    next();
  };
}
