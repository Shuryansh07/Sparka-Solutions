import { route } from '@/server/http/handler.js';
import { IMPORT_LIMIT, importProducts } from '@/server/modules/admin/products.admin.js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const POST = route(async ({ repo, body }) => ({ json: await importProducts(repo, body) }), {
  admin: true,
  limit: IMPORT_LIMIT,
});
