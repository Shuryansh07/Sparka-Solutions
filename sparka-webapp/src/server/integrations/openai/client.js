import OpenAI from 'openai';
import { config } from '../../config/index.js';

let client = null;

// Slate (where the Next.js app runs) cuts requests off at ~30s, so there OpenAI calls give up
// at 25s and the visitor gets the friendly error. The AppSail chat service keeps 60s.
export function openAITimeoutMs(env) {
  const override = Number(env.OPENAI_TIMEOUT_MS);
  if (override > 0) return override;
  return env.NEXT_RUNTIME ? 25_000 : 60_000;
}

// Created on first use so the API starts fine without an OpenAI key (chat is then disabled).
export function getOpenAI() {
  if (!client) client = new OpenAI({
      apiKey: config.chat.apiKey,
      timeout: openAITimeoutMs(process.env),
      maxRetries: 1,
    });
  return client;
}

export function setOpenAIForTests(fake) {
  client = fake;
}
