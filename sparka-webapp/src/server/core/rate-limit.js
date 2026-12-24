// Per-IP fixed-window rate limits, counted in the shared store (Data Store on Catalyst), so
// they hold when Slate runs several copies of the server. Same budgets and messages as the
// old express-rate-limit setup.
export const RATE_LIMITS = {
  submit: {
    windowMs: 15 * 60 * 1000,
    limit: 30,
    message: 'Too many requests. Please wait a few minutes and try again.',
  },
  // Each chat message costs a model call, so the assistant gets its own, tighter budget.
  chat: {
    windowMs: 10 * 60 * 1000,
    limit: 20,
    message: 'You’ve sent a lot of messages. Please wait a few minutes and try again.',
  },
};

let warned = false;

// Returns null when the request may go ahead, or { status: 429, error } when it may not.
// repo is null off Catalyst (local runs): there is no Data Store, so nothing is limited.
export async function checkRateLimit(repo, kind, ip, now = Date.now) {
  if (!repo) return null;
  const { windowMs, limit, message } = RATE_LIMITS[kind];
  const windowStart = Math.floor(now() / windowMs) * windowMs;
  // Only [A-Za-z0-9-] reaches the store (IPv6 colons and dots become dashes).
  const key = `${kind}-${String(ip).replace(/[^A-Za-z0-9]/g, '-').slice(0, 40)}-${windowStart}`;
  try {
    const count = await repo.hitRateLimit(key, windowStart + windowMs);
    return count > limit ? { status: 429, error: message } : null;
  } catch (err) {
    // A missing RateLimits table or a store hiccup must never block a lead.
    if (!warned) {
      warned = true;
      console.error(`[rate-limit] store unavailable, allowing requests: ${err.message}`);
    }
    return null;
  }
}
