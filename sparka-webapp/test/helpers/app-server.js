// Serves the Next route handlers in src/app/api over plain node:http, so API tests can use
// fetch against a real server exactly as they did against the Express app.
import http from 'node:http';
import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const API_DIR = fileURLToPath(new URL('../../src/app/api/', import.meta.url));

function findRoutes(dir, segments = []) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) out.push(...findRoutes(full, [...segments, name]));
    else if (name === 'route.js') out.push({ segments, file: full });
  }
  return out;
}

// Static segments win over [param], which wins over [...catchAll], as in Next.
const rank = (r) => r.segments.map((s) => (s.startsWith('[...') ? 2 : s.startsWith('[') ? 1 : 0));
const ROUTES = findRoutes(API_DIR).sort((a, b) => {
  const ra = rank(a);
  const rb = rank(b);
  for (let i = 0; i < Math.max(ra.length, rb.length); i++) {
    const d = (ra[i] ?? -1) - (rb[i] ?? -1);
    if (d) return d;
  }
  return 0;
});

function match(parts) {
  for (const r of ROUTES) {
    const params = {};
    let ok = true;
    let i = 0;
    for (; i < r.segments.length; i++) {
      const seg = r.segments[i];
      if (seg.startsWith('[...')) {
        if (i >= parts.length) ok = false;
        else params[seg.slice(4, -1)] = parts.slice(i);
        i = parts.length;
        break;
      }
      if (i >= parts.length) { ok = false; break; }
      if (seg.startsWith('[')) params[seg.slice(1, -1)] = decodeURIComponent(parts[i]);
      else if (seg !== parts[i]) { ok = false; break; }
    }
    if (ok && i === parts.length) return { route: r, params };
  }
  return null;
}

export function createApp() {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const parts = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean);
    const found = url.pathname.startsWith('/api') ? match(parts) : null;
    const chunks = [];
    for await (const c of req) chunks.push(c);
    let response;
    if (!found) response = Response.json({ error: 'Not found' }, { status: 404 });
    else {
      const mod = await import(pathToFileURL(found.route.file).href);
      const handler = mod[req.method];
      const request = new Request(url, {
        method: req.method,
        headers: Object.entries(req.headers).flatMap(([k, v]) => (Array.isArray(v) ? v.map((x) => [k, x]) : [[k, v]])),
        body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks),
      });
      response = handler
        ? await handler(request, { params: Promise.resolve(found.params) })
        : new Response(null, { status: 405 });
    }
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  });
}
