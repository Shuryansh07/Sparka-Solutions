import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { getChatStatus, resetChatApiBaseForTests } from './chat.api.js';

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
  resetChatApiBaseForTests();
});

function fakeFetch(routes) {
  const calls = [];
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    const body = routes[String(url)];
    if (body === undefined) throw new Error(`unexpected fetch ${url}`);
    return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  return calls;
}

test('chat calls go to the base URL the site reports at runtime, fetched once', async () => {
  const calls = fakeFetch({
    '/api/chat-config': { chatApiBase: 'https://chat.example.com/api' },
    'https://chat.example.com/api/chat/status': { enabled: true },
  });
  assert.deepEqual(await getChatStatus(), { enabled: true });
  assert.deepEqual(await getChatStatus(), { enabled: true });
  assert.deepEqual(calls, [
    '/api/chat-config',
    'https://chat.example.com/api/chat/status',
    'https://chat.example.com/api/chat/status',
  ]);
});

test('if the config cannot be loaded, chat falls back to the site API', async () => {
  const calls = [];
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    if (String(url) === '/api/chat-config') throw new Error('offline');
    return new Response(JSON.stringify({ enabled: false }), { status: 200 });
  };
  assert.deepEqual(await getChatStatus(), { enabled: false });
  assert.deepEqual(calls, ['/api/chat-config', '/api/chat/status']);
});
