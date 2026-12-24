import catalyst from 'zcatalyst-sdk-node';
import { config } from '../../config/index.js';

// Catalyst Cache: key -> string value, shared by every Slate and AppSail instance of the
// project. Values live in one segment (config.cache.segmentId; null = the project's default
// segment) and expire after whole hours. Like the Data Store, it needs the x-zc-* headers
// Catalyst adds to each request, so it only exists when running on Catalyst.
export function createCacheSegment(headers) {
  // Started on first use, so a problem with the credentials surfaces as a failed (and
  // caught) cache call rather than breaking the request that created this object.
  let segment = null;
  const seg = () => {
    if (!segment) {
      const cache = catalyst.initialize({ headers }).cache();
      segment = config.cache.segmentId ? cache.segment(config.cache.segmentId) : cache.segment();
    }
    return segment;
  };

  return {
    // The stored string, or null when the key is missing or expired.
    async get(key) {
      const value = await seg().getValue(key);
      return typeof value === 'string' && value !== '' ? value : null;
    },

    // Stores a value for `hours`; a key that already exists is updated instead.
    async put(key, value, hours) {
      try {
        await seg().put(key, value, hours);
      } catch {
        await seg().update(key, value, hours);
      }
    },
  };
}
