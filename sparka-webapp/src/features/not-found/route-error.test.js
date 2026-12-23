import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyRouteError, RELOAD_WINDOW_MS, shouldAutoReload } from './route-error.js';

test('a 404 route response is "not-found"', () => {
  assert.equal(classifyRouteError({ status: 404, statusText: 'Not Found', internal: true }), 'not-found');
});

test('failed dynamic imports in every browser are "stale-build"', () => {
  const messages = [
    'Failed to fetch dynamically imported module: http://localhost:5173/src/features/discovery/pages/DescribePage.jsx',
    'error loading dynamically imported module: https://sparka.example/assets/DescribePage-abc.js',
    'Importing a module script failed.',
    'Unable to preload CSS for /assets/index-abc.css',
  ];
  for (const m of messages) assert.equal(classifyRouteError(new TypeError(m)), 'stale-build', m);
});

test('anything else is "unknown"', () => {
  assert.equal(classifyRouteError(new Error('Cannot read properties of undefined')), 'unknown');
  assert.equal(classifyRouteError({ status: 500 }), 'unknown');
  assert.equal(classifyRouteError(undefined), 'unknown');
});

function memoryStorage() {
  const data = new Map();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)) };
}

test('auto-reload happens once per page, then again only after the window passes', () => {
  const storage = memoryStorage();
  assert.equal(shouldAutoReload(storage, '/discovery/describe', 1000), true);
  assert.equal(shouldAutoReload(storage, '/discovery/describe', 2000), false);
  assert.equal(shouldAutoReload(storage, '/discovery/guide', 2500), true);
  assert.equal(shouldAutoReload(storage, '/discovery/guide', 2500 + RELOAD_WINDOW_MS), true);
});

test('blocked storage never auto-reloads', () => {
  const blocked = {
    getItem() {
      throw new Error('SecurityError');
    },
    setItem() {},
  };
  assert.equal(shouldAutoReload(blocked, '/', 0), false);
});
