import { route } from '@/server/http/handler.js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const STATUSES = ['pending', 'synced', 'failed', 'skipped'];

// Surfaces failed CRM syncs so staff can see and retry them instead of losing leads silently.
export const GET = route(
  async ({ repo, query }) => {
    const crmStatus = STATUSES.includes(query.crmStatus) ? query.crmStatus : undefined;
    return { json: await repo.listSubmissions({ crmStatus }) };
  },
  { admin: true, body: 'none' }
);
