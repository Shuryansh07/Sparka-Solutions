import { route } from '@/server/http/handler.js';
import { AUDIO_TYPES, MAX_AUDIO_BYTES, transcribeAudio } from '@/server/modules/discovery/transcribe.service.js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// Raw audio body (not multipart): Content-Type is the recording's MIME type.
export const POST = route(
  async ({ body, req }) => ({ json: await transcribeAudio(body, req.headers.get('content-type')) }),
  { body: 'raw', rawTypes: AUDIO_TYPES, limit: MAX_AUDIO_BYTES, rateLimit: 'submit' }
);
