import { route } from '@/server/http/handler.js';
import { getDraft, updateDraft } from '@/server/modules/discovery/discovery.service.js';
import { publicDraft } from '../public-draft.js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const GET = route(async ({ repo, params }) => ({ json: publicDraft(await getDraft(repo, params.token)) }), {
  body: 'none',
});

export const PUT = route(
  async ({ repo, params, body }) => ({ json: publicDraft(await updateDraft(repo, params.token, body)) }),
  { rateLimit: 'submit' }
);
