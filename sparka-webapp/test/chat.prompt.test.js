import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildSystemPrompt } from '../src/server/modules/chat/chat.prompt.js';

test('forbids prices', () => {
  assert.ok(buildSystemPrompt().includes('Never state or estimate prices, discounts, quotes, or delivery costs.'));
});

test('is deterministic', () => {
  assert.equal(buildSystemPrompt(), buildSystemPrompt());
});

test('requires search before naming products and gates request_follow_up on consent', () => {
  const prompt = buildSystemPrompt();
  assert.ok(prompt.includes('search_products'));
  assert.ok(prompt.includes('request_follow_up'));
  assert.match(prompt, /consent: true/);
});
