import { config } from '@/server/config/index.js';
import { route } from '@/server/http/handler.js';
import { onCatalyst } from '@/server/http/repo.js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const GET = route(async ({ req }) => ({
  json: {
    status: 'ok',
    catalyst: onCatalyst(req.headers), // Data Store rate limits and CRM products only work there
    crm: config.zoho.leadsEnabled ? 'configured' : 'not-configured',
  },
}), { body: 'none' });
