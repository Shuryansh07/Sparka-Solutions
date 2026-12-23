import assert from 'node:assert/strict';
import { test } from 'node:test';

const { openAITimeoutMs } = await import('../src/server/integrations/openai/client.js');

// Slate cuts requests off at ~30s, so inside Next (NEXT_RUNTIME is set) OpenAI calls must give
// up at 25s and return the friendly error; the AppSail chat service keeps 60s.
test('OpenAI timeout: 25s inside Next, 60s elsewhere, env override wins', () => {
  assert.equal(openAITimeoutMs({ NEXT_RUNTIME: 'nodejs' }), 25_000);
  assert.equal(openAITimeoutMs({}), 60_000);
  assert.equal(openAITimeoutMs({ NEXT_RUNTIME: 'nodejs', OPENAI_TIMEOUT_MS: '15000' }), 15_000);
  assert.equal(openAITimeoutMs({ OPENAI_TIMEOUT_MS: 'junk' }), 60_000);
});
