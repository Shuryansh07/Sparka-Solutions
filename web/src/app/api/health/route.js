import { config } from '@/server/config/index.js';
import { route } from '@/server/http/handler.js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const GET = route(async () => ({
  json: { status: 'ok', store: config.storeDriver, crm: config.crmEnabled ? 'configured' : 'not-configured' },
}), { body: 'none' });
