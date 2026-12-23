import { route } from '@/server/http/handler.js';
import { retryCrmSync } from '@/server/modules/submissions/submission.service.js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const POST = route(async ({ repo, params }) => ({ json: await retryCrmSync(repo, params.reference) }), {
  admin: true,
  body: 'none',
});
