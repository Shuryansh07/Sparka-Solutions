import assert from 'node:assert/strict';
import { test } from 'node:test';

const { TABLES } = await import('../src/server/repositories/catalyst.repository.js');

// Must match the Data Store table names in the Catalyst console (Development, checked 2026-12-23).
test('Catalyst repository uses the Data Store table names that exist', () => {
  assert.deepEqual(TABLES, {
    submissions: 'Submissions',
    drafts: 'DiscoveryDrafts',
    products: 'Products',
    rateLimits: 'RateLimits',
  });
});
