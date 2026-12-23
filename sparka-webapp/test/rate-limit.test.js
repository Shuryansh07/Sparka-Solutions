import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

process.env.STORE_FILE = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sparka-rl-')), 'store.json');
process.env.STORE_DRIVER = 'memory';
const { checkRateLimit, RATE_LIMITS } = await import('../src/server/core/rate-limit.js');
const { createMemoryRateLimits } = await import('../src/server/repositories/memory.repository.js');
const { route } = await import('../src/server/http/handler.js');

const SUBMIT_MSG = 'Too many requests. Please wait a few minutes and try again.';
const CHAT_MSG = 'You’ve sent a lot of messages. Please wait a few minutes and try again.';

test('limits are 30 submits per 15 min and 20 chats per 10 min, with the old messages', () => {
  assert.deepEqual(RATE_LIMITS.submit, { windowMs: 15 * 60 * 1000, limit: 30, message: SUBMIT_MSG });
  assert.deepEqual(RATE_LIMITS.chat, { windowMs: 10 * 60 * 1000, limit: 20, message: CHAT_MSG });
});

test('the 31st submit from one IP in a window gets 429; other IPs are unaffected', async () => {
  const repo = createMemoryRateLimits();
  const now = () => 1_000_000;
  for (let i = 0; i < 30; i++) assert.equal(await checkRateLimit(repo, 'submit', '9.9.9.9', now), null);
  assert.deepEqual(await checkRateLimit(repo, 'submit', '9.9.9.9', now), { status: 429, error: SUBMIT_MSG });
  assert.equal(await checkRateLimit(repo, 'submit', '8.8.8.8', now), null);
});

test('a new window allows requests again', async () => {
  const repo = createMemoryRateLimits();
  let t = 0;
  const now = () => t;
  for (let i = 0; i < 21; i++) await checkRateLimit(repo, 'chat', '1.2.3.4', now);
  assert.equal((await checkRateLimit(repo, 'chat', '1.2.3.4', now))?.status, 429);
  t = RATE_LIMITS.chat.windowMs;
  assert.equal(await checkRateLimit(repo, 'chat', '1.2.3.4', now), null);
});

test('a store that fails lets the request through (never blocks leads)', async () => {
  const orig = console.error;
  console.error = () => {};
  try {
    const broken = { hitRateLimit: async () => { throw new Error('no table'); } };
    assert.equal(await checkRateLimit(broken, 'submit', '1.1.1.1'), null);
  } finally {
    console.error = orig;
  }
});

test('two handler instances sharing one store still stop request 31 (multiple servers)', async () => {
  const req = () => new Request('http://x', { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': '5.5.5.5' }, body: '{}' });
  const a = route(async () => ({ json: { ok: 1 } }), { rateLimit: 'submit' });
  const b = route(async () => ({ json: { ok: 1 } }), { rateLimit: 'submit' });
  const statuses = [];
  for (let i = 0; i < 31; i++) statuses.push((await (i % 2 ? a : b)(req())).status);
  assert.deepEqual(statuses.slice(0, 30), Array(30).fill(200));
  assert.equal(statuses[30], 429);
});
