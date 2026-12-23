import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';

process.env.STORE_DRIVER = 'memory';
const { createApp } = await import('./helpers/app-server.js');

let server;
let base;
before(() => {
  server = createApp().listen(0);
  base = `http://localhost:${server.address().port}/api`;
});
after(() => server.close());
beforeEach(() => {
  delete process.env.CHAT_API_BASE;
});

// The value is read on every request, so a change in the Slate console applies without a rebuild.
test('GET /api/chat-config returns CHAT_API_BASE as set at request time', async () => {
  process.env.CHAT_API_BASE = 'https://chat-one.example.com/api';
  assert.deepEqual(await (await fetch(`${base}/chat-config`)).json(), { chatApiBase: 'https://chat-one.example.com/api' });

  process.env.CHAT_API_BASE = 'https://chat-two.example.com/api/';
  const res = await fetch(`${base}/chat-config`);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await res.json(), { chatApiBase: 'https://chat-two.example.com/api' });
});

test('GET /api/chat-config falls back to the site API when CHAT_API_BASE is not set', async () => {
  assert.deepEqual(await (await fetch(`${base}/chat-config`)).json(), { chatApiBase: '/api' });
});
