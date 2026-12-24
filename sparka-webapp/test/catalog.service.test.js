import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { getProduct, invalidateCatalog, searchProducts, toProduct } from '../src/server/modules/products/catalog.service.js';

// A Zoho CRM Products row, as COQL returns it.
const row = (code, name, extra = {}) => ({
  id: `7673577000000${code.length}${name.length}`,
  Product_Name: name,
  Product_Code: code,
  Manufacturer: 'Brand',
  Product_Category: 'Camera',
  Product_Description: '',
  Description: null,
  Key_Features_Benefits: null,
  Compatibility_Supported_Vehicles: null,
  Installation_Required: '-None-',
  Subscription_Required: false,
  ...extra,
});

const ROWS = [
  row('CAM-DESC', 'Road recorder', { Product_Description: 'A compact dash cam for vans' }),
  row('CAM-NAME', 'Dual dash cam'),
  row('GPS-1', 'Plug-in GPS tracker', { Product_Category: 'GPS', Compatibility_Supported_Vehicles: 'Trailers' }),
];

// Answers COQL with the rows; records each query.
function fakeCrm(rows = ROWS) {
  const crm = {
    queries: [],
    async coql(query) {
      crm.queries.push(query);
      const [, offset, size] = query.match(/LIMIT (\d+), (\d+)/).map(Number);
      return rows.slice(offset, offset + size);
    },
  };
  return crm;
}

beforeEach(() => invalidateCatalog());

test('the CRM query asks only for active, approved products and never for price or cost fields', async () => {
  const crm = fakeCrm();
  await searchProducts(crm, { query: 'cam' });
  const [query] = crm.queries;
  assert.match(query, /FROM Products WHERE Product_Active = true and Product_Status = 'Approved'/);
  assert.doesNotMatch(query, /Price|Cost|Commission|Tax|Qty/i);
});

test('toProduct keeps descriptive fields only and drops -None- picklist values', () => {
  const p = toProduct({ ...row('CAM-1', 'Cam', { Product_Description: 'Line one\nLine two' }), Unit_Price: 99 });
  assert.equal(p.sku, 'CAM-1');
  assert.equal(p.summary, 'Line one');
  assert.equal(p.installation, '');
  assert.equal('Unit_Price' in p || 'price' in p, false);
});

test('a product without a Product Code is found by its record ID', async () => {
  const crm = fakeCrm([row('', 'No code cam', { id: '123' })]);
  const [first] = await searchProducts(crm, { query: 'cam' });
  assert.equal(first.sku, '123');
  assert.equal((await getProduct(crm, '123')).name, 'No code cam');
});

test('the catalog is read page by page', async () => {
  const many = Array.from({ length: 450 }, (_, i) => row(`CAM-${i}`, `Camera ${i}`));
  const crm = fakeCrm(many);
  await searchProducts(crm, { query: 'camera' });
  assert.equal(crm.queries.length, 3);
  assert.equal((await getProduct(crm, 'CAM-449')).name, 'Camera 449');
});

test('searchProducts ranks name matches above description matches', async () => {
  const results = await searchProducts(fakeCrm(), { query: 'dash cam' });
  assert.equal(results[0].sku, 'CAM-NAME');
  assert.ok(results.some((r) => r.sku === 'CAM-DESC'));
});

test('searchProducts returns summaries only', async () => {
  const [first] = await searchProducts(fakeCrm(), { query: 'dash cam' });
  assert.deepEqual(Object.keys(first).sort(), ['brand', 'category', 'name', 'sku', 'summary']);
});

test('searchProducts matches the CRM category as a keyword', async () => {
  const results = await searchProducts(fakeCrm(), { query: 'gps' });
  assert.deepEqual(results.map((r) => r.sku), ['GPS-1']);
});

test('searchProducts filters by vehicle type against the compatibility text', async () => {
  const results = await searchProducts(fakeCrm(), { vehicleType: 'Trailers' });
  assert.deepEqual(results.map((r) => r.sku), ['GPS-1']);
});

test('searchProducts returns [] for unmatched query', async () => {
  assert.deepEqual(await searchProducts(fakeCrm(), { query: 'asdfgh' }), []);
});

test('searchProducts with no query and no filters returns []', async () => {
  assert.deepEqual(await searchProducts(fakeCrm(), {}), []);
});

test('searchProducts caps limit at 10', async () => {
  const many = Array.from({ length: 15 }, (_, i) => row(`CAM-${i}`, `Camera ${i}`));
  assert.equal((await searchProducts(fakeCrm(many), { query: 'camera', limit: 50 })).length, 10);
  invalidateCatalog();
  assert.equal((await searchProducts(fakeCrm(many), { query: 'camera' })).length, 5);
});

test('catalog is cached until invalidated', async () => {
  const crm = fakeCrm();
  await searchProducts(crm, { query: 'gps' });
  await searchProducts(crm, { query: 'cam' });
  assert.equal(crm.queries.length, 1);
  invalidateCatalog();
  await searchProducts(crm, { query: 'gps' });
  assert.equal(crm.queries.length, 2);
});

test('getProduct returns null for an unknown sku', async () => {
  const crm = fakeCrm();
  assert.equal(await getProduct(crm, 'NOPE'), null);
  assert.equal((await getProduct(crm, 'GPS-1')).name, 'Plug-in GPS tracker');
});

test('an approved vehicle type matches loosely ("Light-duty vans / pickups" finds "vans")', async () => {
  const rows = [
    row('CAM-VAN', 'Dual dash cam', { Compatibility_Supported_Vehicles: 'Cargo vans, pickup trucks' }),
    row('CAM-TRUCK', 'Truck dash cam', { Compatibility_Supported_Vehicles: 'Class 8 heavy trucks' }),
  ];
  const results = await searchProducts(fakeCrm(rows), { query: 'dash cam', vehicleType: 'Light-duty vans / pickups' });
  assert.deepEqual(results.map((r) => r.sku), ['CAM-VAN']);
});

test('falls back to vehicle matches when the keywords match nothing (e.g. non-English query)', async () => {
  const rows = [
    row('CAM-HD', 'AI driver safety camera', { Compatibility_Supported_Vehicles: 'Heavy-duty trucks' }),
    row('CAM-VAN', 'Dual dash cam', { Compatibility_Supported_Vehicles: 'Vans' }),
  ];
  const results = await searchProducts(fakeCrm(rows), { query: 'cámara', vehicleType: 'Heavy-duty trucks' });
  assert.deepEqual(results.map((r) => r.sku), ['CAM-HD']);
});

test('an unmatched query with no filters still returns []', async () => {
  assert.deepEqual(await searchProducts(fakeCrm(), { query: 'cámara' }), []);
});

test('off Catalyst (no x-zc-* headers) the CRM is offline and the catalog is empty', async () => {
  const { getCrm, offlineCrm } = await import('../src/server/integrations/zoho-crm/client.js');
  assert.equal(getCrm(new Headers()), offlineCrm);
  assert.notEqual(getCrm(new Headers({ 'x-zc-projectid': '1' })), offlineCrm);
  assert.deepEqual(await searchProducts(offlineCrm, { query: 'cam' }), []);
});

// --- Shared Catalyst Cache layer ---

const { CACHE_META_KEY, toChunks } = await import('../src/server/modules/products/catalog.service.js');

// In-memory stand-in for a Catalyst Cache segment.
function fakeCache({ failing = false } = {}) {
  const store = new Map();
  return {
    store,
    async get(key) {
      if (failing) throw new Error('cache down');
      return store.get(key) ?? null;
    },
    async put(key, value) {
      if (failing) throw new Error('cache down');
      store.set(key, value);
    },
  };
}

test('a CRM read is written to the shared cache, and another instance reads it without calling the CRM', async () => {
  const cache = fakeCache();
  const first = { ...fakeCrm(), cache };
  await searchProducts(first, { query: 'cam' });
  assert.equal(first.queries.length, 1);
  const meta = JSON.parse(cache.store.get(CACHE_META_KEY));
  assert.equal(meta.chunks, 1);

  invalidateCatalog(); // a second instance: empty process memory
  const second = { ...fakeCrm(), cache };
  const results = await searchProducts(second, { query: 'dash cam' });
  assert.equal(second.queries.length, 0);
  assert.equal(results[0].sku, 'CAM-NAME');
});

test('a shared cache entry older than 30 minutes is refreshed from the CRM', async () => {
  const cache = fakeCache();
  const old = Date.now() - 31 * 60 * 1000;
  cache.store.set(CACHE_META_KEY, JSON.stringify({ fetchedAt: old, chunks: 1 }));
  cache.store.set(`sparka_products_${old}_0`, JSON.stringify([]));
  const crm = { ...fakeCrm(), cache };
  assert.equal((await searchProducts(crm, { query: 'gps' })).length, 1);
  assert.equal(crm.queries.length, 1);
  assert.ok(JSON.parse(cache.store.get(CACHE_META_KEY)).fetchedAt > old);
});

test('a missing chunk counts as a miss, not as an empty catalog', async () => {
  const cache = fakeCache();
  cache.store.set(CACHE_META_KEY, JSON.stringify({ fetchedAt: Date.now(), chunks: 2 }));
  const crm = { ...fakeCrm(), cache };
  assert.equal((await searchProducts(crm, { query: 'gps' })).length, 1);
  assert.equal(crm.queries.length, 1);
});

test('a failing cache falls back to the CRM and the chat still gets products', async (t) => {
  const orig = console.error;
  console.error = () => {};
  t.after(() => (console.error = orig));
  const crm = { ...fakeCrm(), cache: fakeCache({ failing: true }) };
  assert.equal((await searchProducts(crm, { query: 'gps' })).length, 1);
  assert.equal(crm.queries.length, 1);
});

test('the catalog is split into chunks that each fit in one cache value', () => {
  const big = Array.from({ length: 30 }, (_, i) => toProduct(row(`CAM-${i}`, `Camera ${i}`, { Product_Description: 'x'.repeat(3000) })));
  const chunks = toChunks(big);
  assert.ok(chunks.length > 1);
  assert.ok(chunks.every((c) => c.length <= 15000));
  assert.deepEqual(chunks.flatMap((c) => JSON.parse(c)), big);
});
