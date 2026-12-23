import assert from 'node:assert/strict';
import { test } from 'node:test';

process.env.STORE_DRIVER = 'memory';
process.env.ADMIN_API_KEY = 'secret-key';
const { route } = await import('../src/server/http/handler.js');
const { HttpError } = await import('../src/server/core/http-error.js');

const req = (body, headers = {}) =>
  new Request('http://x/api/t', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body });

test('malformed JSON → 400 Invalid JSON body.', async () => {
  const res = await route(async () => ({ json: {} }))(req('{nope'));
  assert.equal(res.status, 400);
  assert.deepEqual(await res.json(), { error: 'Invalid JSON body.' });
});

test('JSON body over 100kb → 413 Request is too large.', async () => {
  const res = await route(async () => ({ json: {} }))(req(JSON.stringify({ a: 'x'.repeat(100_001) })));
  assert.equal(res.status, 413);
  assert.deepEqual(await res.json(), { error: 'Request is too large.' });
});

test('HttpError → its status with { error, details }', async () => {
  const res = await route(async () => {
    throw new HttpError(422, 'Bad', { a: 1 });
  })(req('{}'));
  assert.equal(res.status, 422);
  assert.deepEqual(await res.json(), { error: 'Bad', details: { a: 1 } });
});

test('unexpected error → 500 with the generic message', async () => {
  const orig = console.error;
  console.error = () => {};
  try {
    const res = await route(async () => {
      throw new Error('boom');
    })(req('{}'));
    assert.equal(res.status, 500);
    assert.deepEqual(await res.json(), { error: 'Something went wrong on our side. Please try again.' });
  } finally {
    console.error = orig;
  }
});

test('admin route rejects a wrong key with 401 and accepts the right one', async () => {
  const h = route(async () => ({ json: { ok: true } }), { admin: true });
  assert.equal((await h(req('{}', { 'x-admin-key': 'nope' }))).status, 401);
  assert.deepEqual(await (await h(req('{}', { 'x-admin-key': 'secret-key' }))).json(), { ok: true });
});

test('handler status and body pass through; params and parsed body are provided', async () => {
  const h = route(async ({ body, params }) => ({ status: 201, json: { got: body.n, token: params.token } }));
  const res = await h(req('{"n":5}'), { params: Promise.resolve({ token: 'abc' }) });
  assert.equal(res.status, 201);
  assert.deepEqual(await res.json(), { got: 5, token: 'abc' });
});

test('raw body: allowed type gives a Buffer, other types give undefined', async () => {
  const h = route(async ({ body }) => ({ json: { isBuffer: Buffer.isBuffer(body), len: body?.length ?? null } }), {
    body: 'raw',
    rawTypes: { 'audio/webm': 'webm' },
    limit: 10,
  });
  const audio = (type, data) => new Request('http://x', { method: 'POST', headers: { 'content-type': type }, body: data });
  assert.deepEqual(await (await h(audio('audio/webm;codecs=opus', 'abc'))).json(), { isBuffer: true, len: 3 });
  assert.deepEqual(await (await h(audio('text/plain', 'abc'))).json(), { isBuffer: false, len: null });
  assert.equal((await h(audio('audio/webm', 'x'.repeat(11)))).status, 413);
});

test('client ip comes from x-zc-remote-user-address, then x-forwarded-for', async () => {
  const h = route(async ({ ip }) => ({ json: { ip } }), { body: 'none' });
  const get = (headers) => new Request('http://x', { headers });
  assert.equal((await (await h(get({ 'x-zc-remote-user-address': '1.1.1.1', 'x-forwarded-for': '2.2.2.2' }))).json()).ip, '1.1.1.1');
  assert.equal((await (await h(get({ 'x-forwarded-for': '2.2.2.2, 3.3.3.3' }))).json()).ip, '2.2.2.2');
});

test('strict JSON like Express: bare null, strings and numbers → 400; arrays parse', async () => {
  const h = route(async ({ body }) => ({ json: { isArray: Array.isArray(body) } }));
  for (const raw of ['null', '"text"', '42', 'true']) {
    const res = await h(req(raw));
    assert.equal(res.status, 400, raw);
    assert.deepEqual(await res.json(), { error: 'Invalid JSON body.' });
  }
  assert.deepEqual(await (await h(req('[1,2]'))).json(), { isArray: true });
});
