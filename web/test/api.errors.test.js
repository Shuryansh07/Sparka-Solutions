import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';

process.env.STORE_FILE = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sparka-')), 'store.json');
process.env.STORE_DRIVER = 'memory';
for (const key of ['ZOHO_WEBFORM_XNQSJSDP', 'ZOHO_WEBFORM_XMIWTLD']) process.env[key] = '';
const { createApp } = await import('./helpers/app-server.js');

let server;
let base;
before(() => {
  server = createApp().listen(0);
  base = `http://localhost:${server.address().port}/api`;
});
after(() => server.close());

const post = (url, body, method = 'POST') =>
  fetch(base + url, { method, headers: { 'content-type': 'application/json' }, body: typeof body === 'string' ? body : JSON.stringify(body) });

// Malformed input must get a clear 4xx answer, never a 500.

test('discovery submission with contact: null → 422 with field errors', async () => {
  const res = await post('/discovery/submissions', { route: 'guide', contact: null });
  assert.equal(res.status, 422);
  assert.ok((await res.json()).details.name);
});

test('describe submission with organized: null is treated as "no suggestions" → 201', async () => {
  const res = await post('/discovery/submissions', {
    route: 'describe', narrative: 'Need cameras on 30 vans', organized: null, contact: { name: 'Pat', email: 'pat@example.com', consent: true },
  });
  assert.equal(res.status, 201);
});

test('submission without consent to be contacted → 422 on the consent field', async () => {
  const res = await post('/discovery/submissions', {
    route: 'describe', narrative: 'Need cameras on 30 vans', contact: { name: 'Pat', email: 'pat@example.com' },
  });
  assert.equal(res.status, 422);
  assert.ok((await res.json()).details.consent);
});

test('consultation with contact: null → 422 with field errors', async () => {
  const res = await post('/consultations', { contact: null });
  assert.equal(res.status, 422);
  assert.ok((await res.json()).details.name);
});

test('consultation with a non-object contact (string) → 422', async () => {
  assert.equal((await post('/consultations', { contact: 'pat@example.com' })).status, 422);
});

test('request body over 100kb → 413 with a JSON error', async () => {
  const res = await post('/consultations', { topic: 'x'.repeat(200_000), contact: { name: 'x', email: 'x@y.co' } });
  assert.equal(res.status, 413);
  assert.match((await res.json()).error, /too large/i);
});

test('a JSON body that is not an object → 4xx, not 500', async () => {
  // Arrays parse, then fail validation; bare null/strings are rejected by the strict JSON parser.
  assert.equal((await post('/consultations', '[1,2,3]')).status, 422);
  assert.equal((await post('/discovery/submissions', 'null')).status, 400);
});

test('a saved Discovery can be created, resumed and updated, without saving consent', async () => {
  const created = await post('/discovery/drafts', {
    route: 'guide',
    step: 2,
    answers: { fleetSize: { status: 'answered', value: '5-24' } },
    contact: { name: 'Pat', consent: true, marketingOptIn: true },
  });
  assert.equal(created.status, 201);
  const { token } = await created.json();
  assert.match(token, /^[a-f0-9]{32}$/);

  const resumed = await (await fetch(`${base}/discovery/drafts/${token}`)).json();
  assert.equal(resumed.step, 2);
  assert.equal(resumed.answers.fleetSize.value, '5-24');
  assert.equal(resumed.contact.name, 'Pat');
  assert.equal(resumed.contact.consent, undefined);
  assert.equal(resumed.contact.marketingOptIn, undefined);

  const updated = await post(`/discovery/drafts/${token}`, { route: 'describe', narrative: 'Cameras for vans' }, 'PUT');
  assert.equal(updated.status, 200);
  const body = await updated.json();
  assert.equal(body.token, token);
  assert.equal(body.route, 'describe');
  assert.equal(body.narrative, 'Cameras for vans');
});

test('unknown or malformed saved-Discovery tokens → 404, never a 500', async () => {
  assert.equal((await fetch(`${base}/discovery/drafts/${'0'.repeat(32)}`)).status, 404);
  assert.equal((await fetch(`${base}/discovery/drafts/not-a-token`)).status, 404);
  assert.equal((await post(`/discovery/drafts/${'0'.repeat(32)}`, { route: 'guide' }, 'PUT')).status, 404);
});
