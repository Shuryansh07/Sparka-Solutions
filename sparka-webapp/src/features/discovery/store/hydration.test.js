import assert from 'node:assert/strict';
import { test } from 'node:test';

// A visitor who reloads mid-discovery must get their answers back, but only after the first
// client render, so server HTML and hydration match.
const saved = { state: { answers: { fleet_size: '25-99' }, step: 3, narrative: 'Need cameras' }, version: 1 };
const store = new Map([['sparka-discovery', JSON.stringify(saved)]]);
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};

const { useDiscoveryStore } = await import('./discovery.store.js');

test('discovery store waits for explicit rehydrate', async () => {
  assert.deepEqual(useDiscoveryStore.getState().answers, {});
  assert.equal(useDiscoveryStore.getState().step, 0);
  await useDiscoveryStore.persist.rehydrate();
  assert.deepEqual(useDiscoveryStore.getState().answers, { fleet_size: '25-99' });
  assert.equal(useDiscoveryStore.getState().step, 3);
  assert.equal(useDiscoveryStore.getState().narrative, 'Need cameras');
});
