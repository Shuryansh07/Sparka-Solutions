// Where the browser should send chat requests. Read from CHAT_API_BASE on every request (not
// baked into the build like a NEXT_PUBLIC_ variable), so changing it in the Slate console
// applies at once without a rebuild. Unset means the site's own /api.
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export function GET() {
  const chatApiBase = (process.env.CHAT_API_BASE || '/api').trim().replace(/\/+$/, '');
  return Response.json({ chatApiBase }, { headers: { 'Cache-Control': 'no-store' } });
}
