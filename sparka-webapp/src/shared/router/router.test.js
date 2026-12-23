import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isActivePath, splitTo } from './paths.js';

test('isActivePath matches nested paths unless end is set', () => {
  assert.equal(isActivePath('/discovery/guide', '/discovery', false), true);
  assert.equal(isActivePath('/discovery/guide', '/discovery', true), false);
  assert.equal(isActivePath('/', '/', true), true);
  assert.equal(isActivePath('/discovery', '/discovery', true), true);
  assert.equal(isActivePath('/discoveryx', '/discovery', false), false);
});

test('splitTo separates pathname and hash', () => {
  assert.deepEqual(splitTo('/#how'), { pathname: '/', hash: '#how' });
  assert.deepEqual(splitTo('/solutions'), { pathname: '/solutions', hash: '' });
  assert.deepEqual(splitTo('#how'), { pathname: '', hash: '#how' });
});
