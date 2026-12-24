import library from '../discovery/data/question-library.json' with { type: 'json' };

// The product catalog is the Zoho CRM Products module, read through COQL. Reads go:
//   1. this process's copy (5 min), so a chat turn needs no network call;
//   2. the shared Catalyst Cache segment (30 min), so all instances share one CRM read;
//   3. the CRM itself, after which both caches are refreshed.
// Only active products with Product_Status "Approved" are shown, and only the fields
// below are fetched: price and cost fields (Unit_Price, Unit_Landed_Cost, ...) never leave
// the CRM, so the assistant cannot quote them. Search runs over the cached array, so no
// model- or visitor-supplied text ever reaches a CRM query.

export const VEHICLE_TYPES = library.questions.find((q) => q.id === 'vehicleTypes').options;

const FIELDS = [
  'id',
  'Product_Name',
  'Product_Code',
  'Manufacturer',
  'Product_Category',
  'Product_Description',
  'Description',
  'Key_Features_Benefits',
  'Compatibility_Supported_Vehicles',
  'Installation_Required',
  'Subscription_Required',
];
const PAGE = 200;
const MAX_PRODUCTS = 2000;
const MEMORY_TTL_MS = 5 * 60 * 1000;
const SHARED_TTL_MS = 30 * 60 * 1000;
// Catalyst expires cache keys in whole hours; freshness is checked against SHARED_TTL_MS.
const SHARED_EXPIRY_HOURS = 1;
// One Catalyst Cache value holds at most ~16,000 characters, so the catalog is split.
const CHUNK_CHARS = 15000;
export const CACHE_META_KEY = 'sparka_products_meta';
const chunkKey = (generation, i) => `sparka_products_${generation}_${i}`;
const DEFAULT_LIMIT = 5;
const MAX_LIMIT = 10;

let cache = null; // { products, loadedAt }

export function invalidateCatalog() {
  cache = null;
}

const str = (value, max) => {
  if (typeof value !== 'string') return '';
  const v = value.trim();
  return v === '-None-' ? '' : v.slice(0, max);
};

// One CRM Products row -> the shape the assistant sees. `sku` is what the model passes to
// get_product: the Product Code, or the record ID when a product has none.
export function toProduct(row) {
  const description = str(row.Product_Description, 4000) || str(row.Description, 4000);
  return {
    sku: str(row.Product_Code, 64) || String(row.id),
    name: str(row.Product_Name, 160),
    brand: str(row.Manufacturer, 80),
    category: str(row.Product_Category, 60),
    summary: description.split(/\n/)[0].slice(0, 280),
    description,
    features: str(row.Key_Features_Benefits, 2000),
    vehicles: str(row.Compatibility_Supported_Vehicles, 2000),
    installation: str(row.Installation_Required, 40),
    subscriptionRequired: row.Subscription_Required === true,
  };
}

async function loadProducts(crm) {
  const rows = [];
  for (let offset = 0; offset < MAX_PRODUCTS; offset += PAGE) {
    const page = await crm.coql(
      `SELECT ${FIELDS.join(', ')} FROM Products ` +
        `WHERE Product_Active = true and Product_Status = 'Approved' ` +
        `ORDER BY id LIMIT ${offset}, ${PAGE}`
    );
    rows.push(...page);
    if (page.length < PAGE) break;
  }
  return rows.map(toProduct).filter((p) => p.name);
}

// Splits the catalog into JSON arrays that each fit in one cache value.
export function toChunks(products) {
  const chunks = [];
  let current = [];
  let size = 2;
  for (const product of products) {
    const len = JSON.stringify(product).length + 1;
    if (current.length && size + len > CHUNK_CHARS) {
      chunks.push(JSON.stringify(current));
      current = [];
      size = 2;
    }
    current.push(product);
    size += len;
  }
  chunks.push(JSON.stringify(current));
  return chunks;
}

// The catalog from the shared cache, or null when it is missing, stale or incomplete.
async function readShared(cache, now) {
  const meta = JSON.parse((await cache.get(CACHE_META_KEY)) || 'null');
  if (!meta || now - meta.fetchedAt > SHARED_TTL_MS) return null;
  const products = [];
  for (let i = 0; i < meta.chunks; i++) {
    const chunk = await cache.get(chunkKey(meta.fetchedAt, i));
    if (!chunk) return null;
    products.push(...JSON.parse(chunk));
  }
  return products;
}

// Chunks go under keys unique to this read and the meta key is written last, so a reader
// never mixes chunks from two reads. Old chunks expire on their own.
async function writeShared(cache, products, now) {
  const chunks = toChunks(products);
  for (let i = 0; i < chunks.length; i++) await cache.put(chunkKey(now, i), chunks[i], SHARED_EXPIRY_HOURS);
  await cache.put(CACHE_META_KEY, JSON.stringify({ fetchedAt: now, chunks: chunks.length }), SHARED_EXPIRY_HOURS);
}

async function activeProducts(crm, now = Date.now()) {
  if (cache && now - cache.loadedAt <= MEMORY_TTL_MS) return cache.products;

  // A cache hiccup must never stop the chat: fall through to the CRM.
  let products = null;
  if (crm.cache) {
    products = await readShared(crm.cache, now).catch((err) => {
      console.error(`[catalog] cache read failed: ${err.message}`);
      return null;
    });
  }
  if (!products) {
    products = await loadProducts(crm);
    if (crm.cache) {
      await writeShared(crm.cache, products, now).catch((err) => console.error(`[catalog] cache write failed: ${err.message}`));
    }
  }
  cache = { products, loadedAt: now };
  return products;
}

const toSummary = ({ sku, name, brand, category, summary }) => ({ sku, name, brand, category, summary });

const wordsOf = (text) =>
  String(text || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 2);

// Compatibility is free text in the CRM, so a vehicle type matches loosely on its words:
// "Light-duty vans / pickups" finds a product listing "vans" or "pickup trucks".
function fitsVehicle(product, vehicleType) {
  const text = product.vehicles.toLowerCase();
  if (!text) return false;
  return wordsOf(vehicleType)
    .filter((w) => w.length >= 3 && w !== 'duty')
    .some((w) => text.includes(w.replace(/s$/, '')));
}

function score(product, words) {
  const name = product.name.toLowerCase();
  const brandCategory = `${product.brand} ${product.category} ${product.sku}`.toLowerCase();
  const text = `${product.description} ${product.features} ${product.vehicles}`.toLowerCase();
  let total = 0;
  for (const word of words) {
    if (name.includes(word)) total += 5;
    if (brandCategory.includes(word)) total += 2;
    if (text.includes(word)) total += 1;
  }
  return total;
}

export async function searchProducts(crm, { query, vehicleType, limit } = {}) {
  const words = wordsOf(query);
  if (!words.length && !vehicleType) return [];

  const max = Math.min(Math.max(Number.isInteger(limit) ? limit : DEFAULT_LIMIT, 1), MAX_LIMIT);
  const filtered = (await activeProducts(crm)).filter((p) => !vehicleType || fitsVehicle(p, vehicleType));

  let ranked = filtered.map((p) => ({ p, s: words.length ? score(p, words) : 1 })).filter(({ s }) => s > 0);
  // Keywords that match nothing (e.g. a non-English word) shouldn't hide products the
  // vehicle filter already found.
  if (!ranked.length && vehicleType) ranked = filtered.map((p) => ({ p, s: 1 }));

  return ranked
    .sort((a, b) => b.s - a.s || a.p.name.localeCompare(b.p.name))
    .slice(0, max)
    .map(({ p }) => toSummary(p));
}

export async function getProduct(crm, sku) {
  return (await activeProducts(crm)).find((p) => p.sku === sku) || null;
}
