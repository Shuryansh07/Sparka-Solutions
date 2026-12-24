// In-process stand-in for the Data Store RateLimits table (tests only).
export function createMemoryRateLimits() {
  const hits = new Map();
  return {
    async hitRateLimit(key, expiresAt) {
      const entry = hits.get(key) || { count: 0, expiresAt };
      entry.count += 1;
      hits.set(key, entry);
      return entry.count;
    },
  };
}
