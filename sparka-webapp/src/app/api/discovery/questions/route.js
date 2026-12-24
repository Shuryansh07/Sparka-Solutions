import { route } from '@/server/http/handler.js';
import { library } from '@/server/modules/discovery/discovery.service.js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const GET = route(async () => {
  const { version, maxQuestions, other, applications, questions } = library;
  return { json: { version, maxQuestions, other, applications, questions } };
}, { body: 'none' });
