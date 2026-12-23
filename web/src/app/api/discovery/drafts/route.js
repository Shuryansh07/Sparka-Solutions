import { route } from '@/server/http/handler.js';
import { createDraft } from '@/server/modules/discovery/discovery.service.js';
import { publicDraft } from './public-draft.js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const POST = route(
  async ({ repo, body }) => ({ status: 201, json: publicDraft(await createDraft(repo, body)) }),
  { rateLimit: 'submit' }
);
