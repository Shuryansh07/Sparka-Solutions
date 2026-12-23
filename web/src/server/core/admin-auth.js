import crypto from 'node:crypto';
import { config } from '../config/index.js';

// Timing-safe check of the x-admin-key header; no key configured means admin is closed.
export function isAdminKey(provided) {
  const given = Buffer.from(String(provided || ''));
  const expected = Buffer.from(config.adminApiKey);
  return expected.length > 0 && given.length === expected.length && crypto.timingSafeEqual(given, expected);
}
