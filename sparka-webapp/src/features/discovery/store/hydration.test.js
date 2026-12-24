import assert from 'node:assert/strict';
import { test } from 'node:test';

// A visitor who reloads mid-discovery must get their answers back, but only after the first
// client render, so server HTML and hydration match.
const saved = { state: { answers: { timing: { status: 'answered', value: '1-3 months' } }, step: 3, narrative: 'Need cameras' }, version: 2 };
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
  assert.deepEqual(useDiscoveryStore.getState().answers, { timing: { status: 'answered', value: '1-3 months' } });
  assert.equal(useDiscoveryStore.getState().step, 3);
  assert.equal(useDiscoveryStore.getState().narrative, 'Need cameras');
});

test('answers saved by the older fleet-only Guide Me are dropped instead of loaded', async () => {
  store.set('sparka-discovery', JSON.stringify({ state: { answers: { fleetSize: { status: 'answered', value: '5-24' } }, step: 4 }, version: 1 }));
  useDiscoveryStore.getState().reset();
  await useDiscoveryStore.persist.rehydrate();
  assert.deepEqual(useDiscoveryStore.getState().answers, {});
  assert.equal(useDiscoveryStore.getState().step, 0);
});
