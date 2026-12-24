import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

// Never reach the real CRM webform from tests.
for (const key of ['ZOHO_WEBFORM_XNQSJSDP', 'ZOHO_WEBFORM_XMIWTLD']) process.env[key] = '';
const { createChatTools } = await import('../src/server/modules/chat/chat.tools.js');
const { VEHICLE_TYPES, invalidateCatalog } = await import('../src/server/modules/products/catalog.service.js');

// Zoho CRM Products rows (COQL), including a price field that must never reach the model.
const ROWS = [
  { id: '1', Product_Name: 'Dual dash cam', Product_Code: 'CAM-1', Manufacturer: 'B', Product_Category: 'Camera',
    Product_Description: 'Front + cab', Unit_Price: 199 },
];

// Fake CRM client: never reaches Zoho.
function setup() {
  const crm = { coql: async () => ROWS };
  const events = [];
  const tools = createChatTools({ crm, emit: (event, data) => events.push([event, data]) });
  const run = async (name, args) => JSON.parse(await tools.execute(name, typeof args === 'string' ? args : JSON.stringify(args)));
  return { tools, run, events };
}

const SEARCH = { query: 'dash cam', vehicleType: null, limit: null };
const LEAD = { name: 'Pat Lee', email: 'pat@example.com', phone: null, company: 'Lee Fleet',
  summary: 'Wants dash cams for 30 vans', skus: ['CAM-1'], consent: true };

beforeEach(() => invalidateCatalog());

test('definitions are strict and list every property as required', () => {
  const { tools } = setup();
  assert.deepEqual(tools.definitions.map((d) => d.name).sort(), ['get_product', 'request_follow_up', 'search_products']);
  for (const d of tools.definitions) {
    assert.equal(d.type, 'function');
    assert.equal(d.strict, true);
    assert.equal(d.parameters.additionalProperties, false);
    assert.deepEqual([...d.parameters.required].sort(), Object.keys(d.parameters.properties).sort());
  }
});

test('search_products emits products and returns results JSON', async () => {
  const { run, events } = setup();
  const out = await run('search_products', SEARCH);
  assert.equal(out.results[0].sku, 'CAM-1');
  assert.deepEqual(events, [['products', { items: out.results }]]);
});

test('search_products with no match returns {results: []} and does not emit', async () => {
  const { run, events } = setup();
  assert.deepEqual(await run('search_products', { ...SEARCH, query: 'asdfgh' }), { results: [] });
  assert.equal(events.length, 0);
});

test('null optional fields are treated as not given', async () => {
  const { run } = setup();
  const out = await run('search_products', { query: 'camera dash', vehicleType: null, limit: null });
  assert.equal(out.results.length, 1);
});

test('get_product returns the product without any price field', async () => {
  const { run } = setup();
  const { product } = await run('get_product', { sku: 'CAM-1' });
  assert.equal(product.name, 'Dual dash cam');
  assert.equal('price' in product, false);
  assert.equal('Unit_Price' in product, false);
});

test('get_product unknown sku returns {error: not_found}', async () => {
  const { run } = setup();
  assert.deepEqual(await run('get_product', { sku: 'NOPE' }), { error: 'not_found' });
});

test('returns error output for unparseable arguments', async () => {
  const { run } = setup();
  assert.deepEqual(await run('get_product', '{bad'), { error: 'invalid_arguments' });
  assert.deepEqual(await run('search_products', { query: 5 }), { error: 'invalid_arguments' });
});

test('unknown tool returns {error: unknown_tool}', async () => {
  const { run } = setup();
  assert.deepEqual(await run('delete_everything', {}), { error: 'unknown_tool' });
});

test('request_follow_up rejects missing consent', async () => {
  const { run, events } = setup();
  assert.deepEqual(await run('request_follow_up', { ...LEAD, consent: false }), { error: 'consent_required' });
  assert.equal(events.filter(([e]) => e === 'lead').length, 0);
});

test('request_follow_up rejects invalid contact', async () => {
  const { run, events } = setup();
  const out = await run('request_follow_up', { ...LEAD, email: null, phone: null });
  assert.equal(out.error, 'contact_required');
  assert.equal(events.filter(([e]) => e === 'lead').length, 0);
});

// What the chat lead contains is covered in submission.service.test.js.
test('request_follow_up sends a chat lead and reports its reference', async () => {
  const { run, events } = setup();
  const out = await run('request_follow_up', LEAD);
  assert.match(out.reference, /^SPK-[0-9A-F]{6}$/);
  assert.deepEqual(events.at(-1), ['lead', { reference: out.reference }]);
});

test('search_products offers the approved vehicle types as an enum', async () => {
  const { tools } = setup();
  const search = tools.definitions.find((d) => d.name === 'search_products');
  assert.deepEqual(search.parameters.properties.vehicleType.enum, [...VEHICLE_TYPES, null]);
});

test('search_products asks for English keywords', () => {
  const { tools } = setup();
  const search = tools.definitions.find((d) => d.name === 'search_products');
  assert.match(search.parameters.properties.query.description, /English/);
});
