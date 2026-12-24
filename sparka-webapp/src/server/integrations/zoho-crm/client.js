import catalyst from 'zcatalyst-sdk-node';
import { config } from '../../config/index.js';
import { onCatalyst } from '../../http/repo.js';
import { createCacheSegment } from '../catalyst/cache.js';

// Zoho CRM REST API (product catalog reads), authorized through the Catalyst Connection
// `zohocrm` (Catalyst console > Connections). Leads go through the webform (crm.service.js).
// Catalyst keeps and refreshes the OAuth token; we ask it for the auth header.
// Like the Data Store, this needs the x-zc-* headers Slate and AppSail add to each request,
// so it only works when running on Catalyst.

const TIMEOUT_MS = 15000;
// Catalyst refreshes the token itself; re-asking every few minutes keeps us well inside its
// one-hour life, and a 401 forces a fresh one straight away.
const AUTH_TTL_MS = 5 * 60 * 1000;

let cachedAuth = null; // { headers, at }

export class CrmError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'CrmError';
    this.status = status;
  }
}

async function authHeaders(headers, { fresh = false } = {}) {
  if (!fresh && cachedAuth && Date.now() - cachedAuth.at < AUTH_TTL_MS) return cachedAuth.headers;
  const app = catalyst.initialize({ headers });
  const { headers: auth } = await app.connections().getConnectionCredentials(config.crm.connection);
  cachedAuth = { headers: auth, at: Date.now() };
  return auth;
}

// Builds a client for one incoming request. `fetchImpl` and `getAuth` are for tests.
export function createCrmClient(requestHeaders, { fetchImpl = fetch, getAuth = authHeaders } = {}) {
  const headers = requestHeaders instanceof Headers ? Object.fromEntries(requestHeaders) : requestHeaders;

  async function call(method, path, body, retried = false) {
    const auth = await getAuth(headers, { fresh: retried });
    const res = await fetchImpl(`${config.crm.apiBase}/crm/v8${path}`, {
      method,
      headers: { ...auth, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.status === 401 && !retried) return call(method, path, body, true);
    if (res.status === 204) return null; // e.g. a COQL query with no matching rows
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      throw new CrmError(`Zoho CRM ${method} ${path} HTTP ${res.status}: ${JSON.stringify(data).slice(0, 500)}`, res.status);
    }
    return data;
  }

  return {
    // Runs a COQL SELECT and returns its rows ([] when nothing matched).
    async coql(query) {
      const data = await call('POST', '/coql', { select_query: query });
      return data?.data || [];
    },
  };
}

// Used when not on Catalyst (local runs): the catalog is empty and there is no shared cache.
export const offlineCrm = {
  offline: true,
  cache: null,
  async coql() {
    return [];
  },
};

// The CRM client for one request, with the Catalyst Cache segment the catalog is shared through.
export function getCrm(requestHeaders) {
  if (!onCatalyst(requestHeaders)) return offlineCrm;
  const headers = requestHeaders instanceof Headers ? Object.fromEntries(requestHeaders) : requestHeaders;
  return { ...createCrmClient(headers), cache: createCacheSegment(headers) };
}
