import library from '../discovery/data/question-library.json' with { type: 'json' };

// The product catalog is the Zoho CRM Products module, read through COQL and cached in the
// process. Only active products with Product_Status "Approved" are shown, and only the fields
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
const TTL_MS = 5 * 60 * 1000;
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

async function activeProducts(crm) {
  if (!cache || Date.now() - cache.loadedAt > TTL_MS) {
    cache = { products: await loadProducts(crm), loadedAt: Date.now() };
  }
  return cache.products;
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
