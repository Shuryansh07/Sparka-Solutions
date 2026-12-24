// The chat assistant's API, served from AppSail: it streams replies (Server-Sent Events) and
// can run past Slate's ~30s request limit, which the Next.js app on Slate can't do.
// Everything else it needs (CRM products and leads, rate limits) is the shared code in
// sparka-webapp/src/server; build.mjs bundles it into dist/server.js.
import express from 'express';
import helmet from 'helmet';
import { config } from '../../sparka-webapp/src/server/config/index.js';
import { HttpError } from '../../sparka-webapp/src/server/core/http-error.js';
import { getCrm } from '../../sparka-webapp/src/server/integrations/zoho-crm/client.js';
import { checkRateLimit } from '../../sparka-webapp/src/server/core/rate-limit.js';
import { clientIp } from '../../sparka-webapp/src/server/http/handler.js';
import { getRepo } from '../../sparka-webapp/src/server/http/repo.js';
import { cleanHistory, runChat } from '../../sparka-webapp/src/server/modules/chat/chat.service.js';

const UNAVAILABLE = 'The assistant is unavailable right now. You can still send us your details.';

const headersOf = (req) => new Headers(Object.entries(req.headers).filter(([, v]) => typeof v === 'string'));

// crmFor: the Zoho CRM client for a request's headers (tests pass a fake).
export function createChatApp({ crmFor = getCrm } = {}) {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/chat/status', (_req, res) => {
    res.json({ enabled: config.chat.enabled });
  });

  app.post('/api/chat', async (req, res, next) => {
    let repo;
    try {
      repo = getRepo(headersOf(req));
      const limited = await checkRateLimit(repo, 'chat', clientIp(headersOf(req)));
      if (limited) return res.status(limited.status).json({ error: limited.error });
    } catch (err) {
      return next(err);
    }
    if (!config.chat.enabled) return next(new HttpError(503, 'The assistant is not available.'));

    let messages;
    try {
      messages = cleanHistory(req.body?.messages);
    } catch (err) {
      return next(err);
    }

    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no', // ask proxies not to buffer the stream
    });
    res.flushHeaders();

    const send = (event, data) => {
      if (!res.writableEnded) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    // Stop paying for tokens nobody will read when the visitor closes the chat mid-reply.
    const abort = new AbortController();
    res.on('close', () => {
      if (!res.writableFinished) abort.abort();
    });

    try {
      await runChat({ crm: crmFor(headersOf(req)), messages, emit: send, signal: abort.signal });
    } catch (err) {
      if (!abort.signal.aborted) {
        // Log the kind of failure only: messages and errors may contain contact details.
        console.error(`[chat] ${err.name}${err.status ? ` ${err.status}` : ''}`);
        send('error', { message: UNAVAILABLE });
      }
    }
    send('done', {});
    res.end();
  });

  app.use((_req, _res, next) => next(new HttpError(404, 'Not found')));
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON body.' });
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Request is too large.' });
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message, details: err.details });
    console.error(err);
    res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
  });

  return app;
}
