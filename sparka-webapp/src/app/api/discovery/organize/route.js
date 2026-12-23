import { route } from '@/server/http/handler.js';
import { organizeText } from '@/server/modules/discovery/discovery.service.js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const POST = route(async ({ body }) => ({ json: await organizeText(body?.text) }), { rateLimit: 'submit' });
