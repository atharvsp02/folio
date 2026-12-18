import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAgentMessage,
  formatAgentProviderError,
  sanitizeErrorForLog,
  sanitizeGeminiToolSchema,
  toOpenAITools,
} from '../src/lib/agent-llm.js';
import {
  AGENT_TOOLS,
  CALENDAR_READ_TOOLS,
  GITHUB_TOOLS,
  MANAGER_TOOLS,
  SUPERINTENDENT_TOOLS,
} from '../src/lib/agent-tools.js';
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

test('formatAgentProviderError recognizes Gemini 400 API_KEY_INVALID responses cleanly', () => {
  const msg = formatAgentProviderError(
    new Error('gemini API error (400): {"error":{"message":"API key not valid. Please pass a valid API key.","details":[{"reason":"API_KEY_INVALID"}]}}'),
  );
  assert.match(msg, /401\/403/);
  assert.match(msg, /Settings → AI/);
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

test('formatAgentProviderError handles multiline 404 deprecated/missing model responses cleanly', () => {
  const msg = formatAgentProviderError(
    new Error('gemini API error (404): [{\n  "error": {\n    "code": 404,\n    "message": "This model models/gemini-2.5-flash is no longer available to new users.",\n    "status": "NOT_FOUND"\n  }\n}]'),
  );
  assert.match(msg, /404/);
  assert.match(msg, /Settings → AI/);
});

test('formatAgentProviderError preserves generic fallback contract on unknown errors', () => {
  const msg = formatAgentProviderError(new Error('provider down'));
  assert.match(msg, /did not return a usable response/);
  assert.match(msg, /does not mean the requested records are missing/);
});

test('sanitizeErrorForLog strips API key tokens from logs', () => {
  const cleaned = sanitizeErrorForLog(
    new Error('gemini API error (400): Bearer tok_123456789012 failed for key AIzaSySecretTokenValue123456 and sk-proj-SecretValue123456'),
  );
  assert.doesNotMatch(cleaned, /tok_123456789012/);
  assert.doesNotMatch(cleaned, /AIzaSySecretTokenValue/);
  assert.doesNotMatch(cleaned, /sk-proj-SecretValue/);
  assert.match(cleaned, /\[REDACTED\]/);
});

test('toOpenAITools sanitizes every workspace tool schema cleanly for Gemini OpenAI compatibility', () => {
  const allTools = [...AGENT_TOOLS, ...CALENDAR_READ_TOOLS, ...GITHUB_TOOLS, ...MANAGER_TOOLS, ...SUPERINTENDENT_TOOLS];
  const geminiTools = toOpenAITools(allTools, true);
  assert.equal(geminiTools.length, allTools.length);

  const allowedKeys = new Set(['type', 'properties', 'required', 'items', 'enum', 'description']);
  const walk = (node: any, toolName: string): void => {
    if (!node || typeof node !== 'object') return;
    for (const key of Object.keys(node)) {
      assert.ok(allowedKeys.has(key), `Unexpected schema key "${key}" in ${toolName}`);
    }
    if (node.type === 'object') {
      assert.ok(node.properties && Object.keys(node.properties).length > 0, `Empty object properties in ${toolName}`);
      for (const req of node.required ?? []) {
        assert.ok(req in node.properties, `Missing required field "${req}" in ${toolName}`);
      }
      for (const prop of Object.values(node.properties)) walk(prop, toolName);
    }
    if (node.type === 'array') {
      assert.ok(node.items, `Array missing items in ${toolName}`);
      walk(node.items, toolName);
    }
    if (node.enum) {
      assert.equal(node.type, 'string', `Non-string enum in ${toolName}`);
    }
  };

  for (const tool of geminiTools) {
    assert.equal(tool.type, 'function');
    if (tool.function.parameters) {
      walk(tool.function.parameters, tool.function.name);
    }
  }

  // Zero-arg tools omit `parameters` instead of sending `{ properties: {} }`.
  const workloadTool = geminiTools.find((t) => t.function.name === 'get_workload_balance');
  assert.ok(workloadTool);
  assert.equal('parameters' in workloadTool.function, false);

  // Nested union + const schemas (native_mentions_resolve) flatten into object properties without `const`/`anyOf`.
  assert.equal(sanitizeGeminiToolSchema({ type: 'object', properties: {} }), undefined);
});

test('createAgentMessage sends sanitized Gemini OpenAI payload and parses text/tool responses', async () => {
  const originalFetch = globalThis.fetch;
  let capturedUrl = '';
  let capturedBody: any = null;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    capturedUrl = String(input);
    capturedBody = JSON.parse(String(init?.body ?? '{}'));
    return new Response(
      JSON.stringify({
        choices: [
          {
            finish_reason: 'tool_calls',
            message: {
              content: 'Checking tasks now.',
              tool_calls: [
                {
                  id: 'call_1',
                  type: 'function',
                  function: { name: 'list_spaces', arguments: { limit: 10 } },
                },
              ],
            },
          },
        ],
        usage: { prompt_tokens: 42, completion_tokens: 15 },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  }) as typeof fetch;

  try {
    const result = await createAgentMessage({
      resolved: {
        provider: 'gemini',
        model: 'gemini-3.5-flash-lite',
        apiKey: 'AIzaTestMockKey123456',
      },
      system: 'You are Folie.',
      messages: [{ role: 'user', content: 'hello' }],
      tools: AGENT_TOOLS,
      maxTokens: 4096,
    });

    assert.equal(capturedUrl, 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions');
    assert.equal(capturedBody.model, 'gemini-3.5-flash-lite');
    assert.equal(capturedBody.tools.length, AGENT_TOOLS.length);
    assert.equal(result.stop_reason, 'tool_use');
    assert.deepEqual(result.usage, { input_tokens: 42, output_tokens: 15 });
    assert.equal(result.content[0]?.type, 'text');
    assert.equal(result.content[1]?.type, 'tool_use');
    assert.deepEqual((result.content[1] as any).input, { limit: 10 });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('createAgentMessage preserves Gemini thought_signature (extra_content) across multi-turn tool calls', async () => {
  const originalFetch = globalThis.fetch;
  const capturedBodies: any[] = [];
  const signature = { google: { thought_signature: 'sig_turn1_abc123' } };

  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    const reqBody = JSON.parse(String(init?.body ?? '{}'));
    capturedBodies.push(reqBody);
    if (capturedBodies.length === 1) {
      return new Response(
        JSON.stringify({
          choices: [
            {
              finish_reason: 'tool_calls',
              message: {
                content: null,
                tool_calls: [
                  {
                    id: 'call_search_1',
                    type: 'function',
                    function: { name: 'search_tasks', arguments: '{}' },
                    extra_content: signature,
                  },
                ],
              },
            },
          ],
          usage: { prompt_tokens: 100, completion_tokens: 10 },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }
    return new Response(
      JSON.stringify({
        choices: [
          {
            finish_reason: 'stop',
            message: { content: 'Found REMA-1 and REMA-2.' },
          },
        ],
        usage: { prompt_tokens: 150, completion_tokens: 12 },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  }) as typeof fetch;

  try {
    const turn1 = await createAgentMessage({
      resolved: { provider: 'gemini', model: 'gemini-3.5-flash-lite', apiKey: 'AIzaTestMockKey123456' },
      system: 'You are Folie.',
      messages: [{ role: 'user', content: 'which tasks exist' }],
      tools: AGENT_TOOLS,
      maxTokens: 4096,
    });

    const turn2 = await createAgentMessage({
      resolved: { provider: 'gemini', model: 'gemini-3.5-flash-lite', apiKey: 'AIzaTestMockKey123456' },
      system: 'You are Folie.',
      messages: [
        { role: 'user', content: 'which tasks exist' },
        { role: 'assistant', content: turn1.content },
        { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'call_search_1', content: 'REMA-1, REMA-2' }] },
      ],
      tools: AGENT_TOOLS,
      maxTokens: 4096,
    });

    const replayAssistantMsg = capturedBodies[1].messages.find((m: any) => m.role === 'assistant');
    assert.ok(replayAssistantMsg);
    assert.deepEqual(replayAssistantMsg.tool_calls[0].extra_content, signature);
    assert.equal(turn2.stop_reason, 'end_turn');
  } finally {
    globalThis.fetch = originalFetch;
  }
});
