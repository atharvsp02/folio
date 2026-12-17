import test from 'node:test';
import assert from 'node:assert/strict';
import { formatAgentProviderError } from '../src/lib/agent-llm.js';
import { folieReplyForProviderError } from '../src/workers/handlers/agent-reply.js';

test('formatAgentProviderError gives actionable rate-limit guidance without leaking error details', () => {
  const msg = formatAgentProviderError(new Error('openrouter API error (429): Quota exceeded for sk-or-secret-123'));
  assert.match(msg, /429/);
  assert.match(msg, /rate-limited/i);
  assert.match(msg, /does not mean the requested records are missing/i);
  assert.doesNotMatch(msg, /sk-or-secret/);
});

test('formatAgentProviderError explains 401/403 authentication errors cleanly', () => {
  const msg = formatAgentProviderError(new Error('gemini API error (401): Invalid API key AIzaSecretKey'));
  assert.match(msg, /401\/403/);
  assert.match(msg, /Settings → AI/);
  assert.doesNotMatch(msg, /AIzaSecretKey/);
});

test('formatAgentProviderError explains 402 credit/billing errors cleanly', () => {
  const msg = formatAgentProviderError(new Error('deepseek API error (402): Insufficient Balance'));
  assert.match(msg, /402/);
  assert.match(msg, /credits|billing/i);
});

test('formatAgentProviderError explains timeout and missing key errors cleanly', () => {
  assert.match(
    formatAgentProviderError(new Error('The operation was aborted due to timeout')),
    /timed out/i,
  );
  assert.match(
    folieReplyForProviderError(new Error('gemini API key not configured (org or env)')),
    /AI is not configured/i,
  );
});

test('formatAgentProviderError preserves generic fallback contract on unknown errors', () => {
  const msg = formatAgentProviderError(new Error('provider down'));
  assert.match(msg, /did not return a usable response/);
  assert.match(msg, /does not mean the requested records are missing/);
});
