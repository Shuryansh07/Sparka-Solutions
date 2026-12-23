import { route } from '@/server/http/handler.js';
import { requestConsultation } from '@/server/modules/consultation/consultation.service.js';
import { publicReceipt } from '@/server/modules/submissions/submission.service.js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const POST = route(
  async ({ body }) => ({ status: 201, json: publicReceipt(await requestConsultation(body)) }),
  { rateLimit: 'submit' }
);
