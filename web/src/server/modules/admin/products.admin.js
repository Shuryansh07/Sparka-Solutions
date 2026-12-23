import { HttpError } from '../../core/http-error.js';
import { invalidateCatalog } from '../products/catalog.service.js';
import { CATEGORIES, cleanProduct } from '../products/products.validation.js';

const MAX_ROWS = 500;

// The import body can be far larger than the default 100kb JSON limit, so its route allows 2mb.
export const IMPORT_LIMIT = 2_000_000;

// Valid rows are upserted; invalid rows are reported back. Never all-or-nothing, so one bad
// row in a spreadsheet export doesn't block the rest of the catalog.
export async function importProducts(repo, body) {
  const rows = body?.products;
  if (!Array.isArray(rows)) throw new HttpError(422, 'Send { "products": [...] }.');
  if (rows.length > MAX_ROWS) throw new HttpError(422, `Import at most ${MAX_ROWS} products per request.`);

  const valid = [];
  const rejected = [];
  rows.forEach((row, index) => {
    try {
      valid.push(cleanProduct(row, CATEGORIES));
    } catch (err) {
      if (!(err instanceof HttpError)) throw err;
      rejected.push({ index, sku: typeof row?.sku === 'string' ? row.sku : null, errors: err.details });
    }
  });

  const result = valid.length ? await repo.upsertProducts(valid) : { inserted: 0, updated: 0 };
  invalidateCatalog();
  return { ...result, rejected };
}

export const listAllProducts = (repo) => repo.listProducts();
