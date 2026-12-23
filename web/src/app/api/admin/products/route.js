import { route } from '@/server/http/handler.js';
import { listAllProducts } from '@/server/modules/admin/products.admin.js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const GET = route(async ({ repo }) => ({ json: await listAllProducts(repo) }), { admin: true, body: 'none' });
