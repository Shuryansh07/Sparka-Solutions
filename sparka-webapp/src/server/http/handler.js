import { isAdminKey } from '../core/admin-auth.js';
import { HttpError } from '../core/http-error.js';
import { getRepo } from './repo.js';

// What Express middleware did for the old API (body parsing and limits, error shape,
// admin key, rate limits, repository per request), as one wrapper for Next route handlers.
//
//   export const POST = route(async ({ body, repo, params }) => ({ status: 201, json: {...} }), opts)
//
// opts: body 'json' | 'raw' | 'none' (default json for POST/PUT), limit in bytes (default 100kb),
//       rawTypes (object keyed by allowed base MIME types), admin, rateLimit 'submit' | 'chat'.

const JSON_LIMIT = 100_000;
const GENERIC = 'Something went wrong on our side. Please try again.';

const json = (status, body) => Response.json(body, { status });
const baseType = (value) => String(value || '').split(';')[0].trim().toLowerCase();

export function clientIp(headers) {
  return headers.get('x-zc-remote-user-address') || headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
}

async function readBody(req, { body: kind, limit, rawTypes }) {
  if (kind === 'none' || req.method === 'GET' || req.method === 'HEAD') return undefined;
  const declared = Number(req.headers.get('content-length'));
  if (declared > limit) throw new HttpError(413, 'Request is too large.');
  const buf = Buffer.from(await req.arrayBuffer());
  if (buf.length > limit) throw new HttpError(413, 'Request is too large.');

  if (kind === 'raw') return rawTypes && baseType(req.headers.get('content-type')) in rawTypes ? buf : undefined;
  if (!buf.length) return {};
  let parsed;
  try {
    parsed = JSON.parse(buf.toString('utf8'));
  } catch {
    throw new HttpError(400, 'Invalid JSON body.');
  }
  // Strict like express.json(): only objects and arrays are valid request bodies.
  if (parsed === null || typeof parsed !== 'object') throw new HttpError(400, 'Invalid JSON body.');
  return parsed;
}

export function route(fn, opts = {}) {
  const options = { body: 'json', limit: JSON_LIMIT, ...opts };
  return async function handler(req, ctx) {
    try {
      if (options.admin && !isAdminKey(req.headers.get('x-admin-key'))) throw new HttpError(401, 'Unauthorized');
      const repo = getRepo(req.headers);
      const ip = clientIp(req.headers);
      if (options.rateLimit) {
        const { checkRateLimit } = await import('../core/rate-limit.js');
        const limited = await checkRateLimit(repo, options.rateLimit, ip);
        if (limited) return json(limited.status, { error: limited.error });
      }
      const body = await readBody(req, options);
      const params = (await ctx?.params) || {};
      const query = Object.fromEntries(new URL(req.url).searchParams);
      const result = await fn({ req, repo, params, body, query, ip });
      return json(result?.status || 200, result?.json ?? null);
    } catch (err) {
      if (err instanceof HttpError) {
        const payload = err.details === undefined ? { error: err.message } : { error: err.message, details: err.details };
        return json(err.status, payload);
      }
      console.error(err);
      return json(500, { error: GENERIC });
    }
  };
}
