import { route } from '@/server/http/handler.js';
import { submitDiscovery } from '@/server/modules/discovery/discovery.service.js';
import { publicReceipt } from '@/server/modules/submissions/submission.service.js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const POST = route(
  async ({ repo, body }) => ({ status: 201, json: publicReceipt(await submitDiscovery(repo, body)) }),
  { rateLimit: 'submit' }
);
