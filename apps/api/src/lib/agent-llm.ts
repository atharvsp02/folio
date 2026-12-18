/**
 * Provider-agnostic agent reasoning primitive.
 *
 * Folie's reasoning loops (agent-runner.ts, agent-stream-loop.ts) were written
 * against the Anthropic SDK — Anthropic-shaped `messages`, `tools`, and
 * `tool_use`/`tool_result` content blocks. This module exposes one function,
 * `createAgentMessage`, that accepts that same Anthropic shape but dispatches
 * to whichever provider the org pinned for the `reason` task and returns a
 * normalized Anthropic-shaped response. That lets the loops stay unchanged in
 * their data model while gaining OpenAI / OpenRouter / Ollama support.
 *
 * Both loops use the NON-streaming `messages.create` (they fake-stream the
 * returned text word-by-word), so this primitive is non-streaming too — no SSE
 * delta handling required.
 *
 * Translation responsibilities for non-Anthropic providers:
 *   - request: Anthropic system+messages+tools → OpenAI/Ollama chat shape
 *   - response: OpenAI/Ollama choice → Anthropic content blocks (text + tool_use)
 *   - prompt caching (cache_control) is Anthropic-only and applied here, so
 *     callers pass a plain `system` string + plain `tools`.
 */
import Anthropic from '@anthropic-ai/sdk';
import type { ResolvedReasonProvider } from './org-ai-config.js';
import { anthropicClientAddress, requireAiProviderAddress } from './ai-provider-address.js';
import { assertNotPaused } from './paused-start.js';

export type AgentMessageResult = {
  content: Anthropic.ContentBlock[];
  stop_reason: string | null;
  usage: { input_tokens: number; output_tokens: number; cache_read?: number; cache_write?: number };
};

export type CreateAgentMessageParams = {
  resolved: ResolvedReasonProvider;
  system: string;
  messages: Anthropic.MessageParam[];
  tools: Anthropic.Tool[];
  maxTokens: number;
  abortSignal?: AbortSignal;
  /** Trusted private-turn opt-in; ordinary callers retain existing transport. */
  privateResponseBytes?: number;
};

/** A caller signal (for example a client disconnect) adds to the provider
 * deadline; it must never replace it. */
function providerDeadlineSignal(p: CreateAgentMessageParams, timeoutMs: number): AbortSignal {
  const deadline = AbortSignal.timeout(timeoutMs);
  return p.abortSignal ? AbortSignal.any([p.abortSignal, deadline]) : deadline;
}

async function agentFetch(p: CreateAgentMessageParams, input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const response = await fetch(input, p.privateResponseBytes === undefined ? init : { ...init, redirect: 'error' });
  if (p.privateResponseBytes === undefined) return response;
  const limit = p.privateResponseBytes;
  if (!Number.isSafeInteger(limit) || limit <= 0 || limit > 524_288) {
    await response.body?.cancel();
    throw new Error('Private model transport unavailable');
  }
  const reader = response.body?.getReader();
  if (!reader) return response;
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > limit) throw new Error('Private model response exceeds its bound');
      chunks.push(value);
    }
    // No untrusted provider error text is surfaced by the private path.
    if (!response.ok) throw new Error('Private model request failed');
    const body = new Uint8Array(bytes);
    let offset = 0;
    for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.byteLength; }
    return new Response(body, { status: response.status, statusText: response.statusText, headers: response.headers });
  } catch (error) {
    await reader.cancel().catch(() => undefined);
    throw error;
  } finally { reader.releaseLock(); }
}

export async function createAgentMessage(params: CreateAgentMessageParams): Promise<AgentMessageResult> {
  assertNotPaused('the language model provider');
  // Hosted mode: refuses Ollama and custom addresses, pins standard ones.
  // Self-hosted: the resolved baseUrl is returned unchanged.
  const baseUrl = requireAiProviderAddress(params.resolved.provider, params.resolved.baseUrl);
  const p = baseUrl === params.resolved.baseUrl ? params : { ...params, resolved: { ...params.resolved, baseUrl } };
  switch (p.resolved.provider) {
    case 'anthropic':
      return callAnthropicAgent(p);
    case 'openai':
      // GPT-5/6 families + o-series are reasoning models. With function tools +
      // reasoning_effort they're only supported on the Responses API
      // (/v1/responses), not Chat Completions. Route them there.
      return isOpenAIReasoningModel(p.resolved.model)
        ? callOpenAIResponsesAgent(p)
        : callOpenAIAgent(p);
    case 'openrouter':
    case 'gemini':
    case 'deepseek':
      return callOpenAIAgent(p);
    case 'ollama':
      return callOllamaAgent(p);
    default:
      throw new Error(`Unsupported agent provider: ${(p.resolved as any).provider}`);
  }
}

export function isOpenAIReasoningModel(model: string): boolean {
  return /^(gpt-[56](?:[.-]|$)|o1|o3|o4)/i.test(model);
}

// ─── Anthropic (native passthrough + prompt caching) ───

async function callAnthropicAgent(p: CreateAgentMessageParams): Promise<AgentMessageResult> {
  if (!p.resolved.apiKey) throw new Error('Anthropic API key not configured (org or env)');
  // SDK environment headers are outside the immutable private credential review.
  if (p.privateResponseBytes !== undefined && process.env.ANTHROPIC_CUSTOM_HEADERS?.trim()) {
    throw new Error('Private Anthropic custom headers unavailable');
  }
  const anthropic = new Anthropic({ apiKey: p.resolved.apiKey, timeout: 60_000, logLevel: 'off',
    maxRetries: p.privateResponseBytes === undefined ? 1 : 0,
    ...(p.privateResponseBytes === undefined ? anthropicClientAddress() : { baseURL: p.resolved.baseUrl }),
    ...(p.privateResponseBytes === undefined ? {} : { authToken: null }),
    ...(p.privateResponseBytes === undefined ? {} : { fetch: (input, init) => agentFetch(p, input, init) }),
  });

  // Two cache breakpoints: end of system, end of tools list — both stable
  // across iterations within a turn, so re-reads cost 10%.
  const cachedSystem: Anthropic.TextBlockParam[] = [
    { type: 'text', text: p.system, cache_control: { type: 'ephemeral' } },
  ];
  const cachedTools: Anthropic.Tool[] =
    p.tools.length > 0
      ? [...p.tools.slice(0, -1), { ...p.tools[p.tools.length - 1]!, cache_control: { type: 'ephemeral' } }]
      : p.tools;

  const response = await anthropic.messages.create(
    {
      model: p.resolved.model,
      max_tokens: p.maxTokens,
      system: cachedSystem,
      messages: p.messages,
      tools: cachedTools,
    },
    p.abortSignal ? { signal: p.abortSignal } : undefined,
  );

  return {
    content: response.content,
    stop_reason: response.stop_reason,
    usage: {
      input_tokens: response.usage?.input_tokens ?? 0,
      output_tokens: response.usage?.output_tokens ?? 0,
      cache_read: (response.usage as any)?.cache_read_input_tokens ?? 0,
      cache_write: (response.usage as any)?.cache_creation_input_tokens ?? 0,
    },
  };
}

// ─── OpenAI / OpenRouter / Gemini / DeepSeek (OpenAI-compatible chat/completions) ───

const DEFAULT_OPENAI_COMPAT_BASE_URLS: Record<string, string> = {
  openai: 'https://api.openai.com/v1',
  openrouter: 'https://openrouter.ai/api/v1',
  gemini: 'https://generativelanguage.googleapis.com/v1beta/openai',
  deepseek: 'https://api.deepseek.com/v1',
};

const KEY_SECRET_PATTERN = /(Bearer\s+[A-Za-z0-9._-]+|AIza[A-Za-z0-9_-]{10,}|sk-[A-Za-z0-9_-]{10,}|xai-[A-Za-z0-9_-]{10,})/gi;

export function sanitizeErrorForLog(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return message.replace(KEY_SECRET_PATTERN, '[REDACTED]').slice(0, 400);
}

/**
 * Formats upstream provider failures into clear, actionable chat replies
 * without exposing API keys, headers, or raw provider dumps.
 */
export function formatAgentProviderError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error ?? '');
  if (/(?:API key.*not configured|no usable reasoning provider|no.*provider.*configured)/i.test(message)) {
    return 'AI is not configured for this workspace. Ask a workspace admin to configure a provider in Settings → AI.';
  }
  if (/(\b429\b|rate[-_ ]limit|too many requests|quota exceeded|resource_exhausted)/i.test(message)) {
    return 'The AI provider rate-limited this request (429). Please retry in a moment. This failure does not mean the requested records are missing.';
  }
  if (/(\b401\b|\b403\b|unauthorized|invalid.*api[-_ ]key|api[-_ ]?key[-_ ]?invalid|api[-_ ]?key not valid|incorrect api key|authentication|permission_denied)/i.test(message)) {
    return 'The AI provider rejected the configured API key (401/403). Ask a workspace admin to verify it in Settings → AI. This failure does not mean the requested records are missing.';
  }
  if (/(\b402\b|insufficient.*(?:credits|balance|quota)|payment required|billing)/i.test(message)) {
    return 'The AI provider reported insufficient credits or billing limits (402). Please check your provider account. This failure does not mean the requested records are missing.';
  }
  if (/(?:model[\s\S]*?not found|\b404\b[\s\S]*?(?:model|not[_ ]found|no longer available))/i.test(message)) {
    return 'The configured AI model was not found or is no longer available at the provider (404). Check the model name in Settings → AI. This failure does not mean the requested records are missing.';
  }
  if (/(?:timed out|timeout|aborted|ETIMEDOUT|ECONNREFUSED|ENOTFOUND|fetch failed)/i.test(message)) {
    return 'The AI provider timed out or could not be reached. Please retry. This failure does not mean the requested records are missing.';
  }
  return 'I could not complete this lookup because the AI provider did not return a usable response. Please retry. This failure does not mean the requested records are missing.';
}

async function callOpenAIAgent(p: CreateAgentMessageParams): Promise<AgentMessageResult> {
  if (!p.resolved.apiKey) {
    throw new Error(`${p.resolved.provider} API key not configured (org or env)`);
  }
  const fallbackBaseUrl = DEFAULT_OPENAI_COMPAT_BASE_URLS[p.resolved.provider] || 'https://api.openai.com/v1';
  const baseURL = (p.resolved.baseUrl || fallbackBaseUrl).replace(/\/$/, '');
  const useGeminiSchema = p.resolved.provider === 'gemini' || baseURL.includes('generativelanguage.googleapis.com');

  // GPT-5/6 families + o-series are reasoning models: they reject `max_tokens`
  // (require `max_completion_tokens`), accept `reasoning_effort`, and need a
  // larger budget since hidden reasoning tokens count against the limit.
  const isReasoning = isOpenAIReasoningModel(p.resolved.model.replace(/^openai\//, ''));

  const body: any = {
    model: p.resolved.model,
    messages: toOpenAIMessages(p.system, p.messages, useGeminiSchema),
  };
  if (isReasoning) {
    body.max_completion_tokens = Math.max(p.maxTokens, 16384);
    if (p.resolved.reasoningEffort) body.reasoning_effort = p.resolved.reasoningEffort;
  } else {
    body.max_tokens = p.maxTokens;
  }
  if (p.tools.length > 0) {
    body.tools = toOpenAITools(p.tools, useGeminiSchema);
    body.tool_choice = 'auto';
  }

  const res = await agentFetch(p, `${baseURL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${p.resolved.apiKey}`,
    },
    body: JSON.stringify(body),
    signal: providerDeadlineSignal(p, 60_000),
  });

  if (!res.ok) {
    const t = await res.text().catch(() => '');
    const err = new Error(`${p.resolved.provider} API error (${res.status}): ${t.slice(0, 500)}`);
    console.error(`[agent-llm] ${sanitizeErrorForLog(err)}`);
    throw err;
  }

  const data = await res.json();
  const choice = data.choices?.[0];
  return {
    content: fromOpenAIMessage(choice?.message),
    stop_reason: mapFinishReason(choice?.finish_reason),
    usage: {
      input_tokens: data.usage?.prompt_tokens ?? 0,
      output_tokens: data.usage?.completion_tokens ?? 0,
    },
  };
}

// ─── OpenAI Responses API (/v1/responses — reasoning models w/ tools) ───

async function callOpenAIResponsesAgent(p: CreateAgentMessageParams): Promise<AgentMessageResult> {
  if (!p.resolved.apiKey) throw new Error('openai API key not configured (org or env)');
  const baseURL = (p.resolved.baseUrl || 'https://api.openai.com/v1').replace(/\/$/, '');

  const body: any = {
    model: p.resolved.model,
    instructions: p.system,
    input: toResponsesInput(p.messages),
    // Reasoning tokens count against this budget — keep headroom above the
    // caller's output target so tool-calling turns aren't starved.
    max_output_tokens: Math.max(p.maxTokens, 16384),
    store: false,
  };
  if (p.resolved.reasoningEffort) body.reasoning = { effort: p.resolved.reasoningEffort };
  if (p.tools.length > 0) {
    body.tools = toResponsesTools(p.tools);
    body.tool_choice = 'auto';
  }

  const res = await agentFetch(p, `${baseURL}/responses`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${p.resolved.apiKey}`,
    },
    body: JSON.stringify(body),
    signal: providerDeadlineSignal(p, 120_000),
  });

  if (!res.ok) {
    const t = await res.text().catch(() => '');
    throw new Error(`openai responses API error (${res.status}): ${t.slice(0, 500)}`);
  }

  const data = await res.json();
  // HTTP success does not mean generation completed. Never turn truncated
  // function arguments (or a failed/empty response) into executable tool calls.
  if (data.status !== 'completed') {
    throw new Error('AI provider response incomplete; retry the request.');
  }
  const content = fromResponsesOutput(data);
  if (!content.some((block) => block.type === 'tool_use' || (block.type === 'text' && block.text.trim()))) {
    throw new Error('AI provider returned an empty response; retry the request.');
  }
  const hasToolCall = (data.output ?? []).some((o: any) => o.type === 'function_call');
  return {
    content,
    stop_reason: hasToolCall ? 'tool_use' : 'end_turn',
    usage: {
      input_tokens: data.usage?.input_tokens ?? 0,
      output_tokens: data.usage?.output_tokens ?? 0,
    },
  };
}

// ─── Ollama (/api/chat, OpenAI-ish tool calling on capable models) ───

async function callOllamaAgent(p: CreateAgentMessageParams): Promise<AgentMessageResult> {
  const baseURL = (p.resolved.baseUrl || 'http://localhost:11434').replace(/\/$/, '');

  const body: any = {
    model: p.resolved.model,
    messages: toOllamaMessages(p.system, p.messages),
    stream: false,
  };
  if (p.tools.length > 0) {
    body.tools = toOpenAITools(p.tools);
  }

  const res = await agentFetch(p, `${baseURL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: providerDeadlineSignal(p, 120_000),
  });

  if (!res.ok) {
    const t = await res.text().catch(() => '');
    throw new Error(`ollama API error (${res.status}): ${t.slice(0, 500)}`);
  }

  const data = await res.json();
  return {
    content: fromOllamaMessage(data.message),
    stop_reason: (data.message?.tool_calls?.length ?? 0) > 0 ? 'tool_use' : 'end_turn',
    usage: {
      input_tokens: data.prompt_eval_count ?? 0,
      output_tokens: data.eval_count ?? 0,
    },
  };
}

// ─── Request translation ───

function sanitizeGeminiSchemaNode(node: unknown, isRoot = false): Record<string, any> {
  if (!node || typeof node !== 'object' || Array.isArray(node)) {
    return isRoot ? { type: 'object', properties: {} } : { type: 'string' };
  }
  const s = node as Record<string, any>;
  const desc = typeof s.description === 'string' && s.description.trim() ? s.description.trim() : undefined;

  if ('const' in s) {
    const v = s.const;
    if (typeof v === 'string') {
      return { type: 'string', enum: [v], ...(desc ? { description: desc } : {}) };
    }
    if (typeof v === 'boolean') return { type: 'boolean', ...(desc ? { description: desc } : {}) };
    if (typeof v === 'number') {
      return { type: Number.isInteger(v) ? 'integer' : 'number', ...(desc ? { description: desc } : {}) };
    }
    return { type: 'string', ...(desc ? { description: desc } : {}) };
  }

  if (Array.isArray(s.allOf) && s.allOf.length > 0) {
    const mergedProps: Record<string, any> = {};
    const mergedReq = new Set<string>();
    let firstNonObject: Record<string, any> | undefined;
    for (const branch of s.allOf) {
      const sanitized = sanitizeGeminiSchemaNode(branch, false);
      if (sanitized.type === 'object' && sanitized.properties) {
        Object.assign(mergedProps, sanitized.properties);
        for (const req of sanitized.required ?? []) mergedReq.add(req);
      } else if (!firstNonObject) {
        firstNonObject = sanitized;
      }
    }
    if (Object.keys(mergedProps).length > 0) {
      const reqList = [...mergedReq].filter((k) => k in mergedProps);
      return {
        type: 'object',
        properties: mergedProps,
        ...(reqList.length > 0 ? { required: reqList } : {}),
        ...(desc ? { description: desc } : {}),
      };
    }
    if (firstNonObject) return desc && !firstNonObject.description ? { ...firstNonObject, description: desc } : firstNonObject;
  }

  const unionBranches = Array.isArray(s.oneOf) ? s.oneOf : Array.isArray(s.anyOf) ? s.anyOf : null;
  if (unionBranches) {
    const nonNull = unionBranches.filter((v: any) => v && typeof v === 'object' && v.type !== 'null');
    if (nonNull.length === 0) return { type: 'string', ...(desc ? { description: desc } : {}) };
    if (nonNull.length === 1) {
      const single = sanitizeGeminiSchemaNode(nonNull[0], isRoot);
      return desc && !single.description ? { ...single, description: desc } : single;
    }
    const sanitizedBranches = nonNull.map((b: any) => sanitizeGeminiSchemaNode(b, false));
    const firstBranch = sanitizedBranches[0] ?? { type: 'string' };
    if (sanitizedBranches.every((b) => b.type === 'object' && b.properties && Object.keys(b.properties).length > 0)) {
      const mergedProps: Record<string, any> = {};
      for (const b of sanitizedBranches) {
        for (const [k, propSchema] of Object.entries<any>(b.properties)) {
          if (!mergedProps[k]) {
            mergedProps[k] = { ...propSchema };
          } else if (mergedProps[k].type === 'string' && propSchema.type === 'string' && mergedProps[k].enum && propSchema.enum) {
            mergedProps[k] = {
              ...mergedProps[k],
              enum: [...new Set([...mergedProps[k].enum, ...propSchema.enum])],
            };
          }
        }
      }
      const firstReq: string[] = firstBranch.required ?? [];
      const sharedReq = firstReq.filter((r) => sanitizedBranches.every((b) => Array.isArray(b.required) && b.required.includes(r)) && r in mergedProps);
      return {
        type: 'object',
        properties: mergedProps,
        ...(sharedReq.length > 0 ? { required: sharedReq } : {}),
        ...(desc ? { description: desc } : {}),
      };
    }
    if (sanitizedBranches.every((b) => b.type === firstBranch.type)) {
      const baseType = firstBranch.type;
      if (baseType === 'string' && sanitizedBranches.every((b) => Array.isArray(b.enum))) {
        const mergedEnum = [...new Set(sanitizedBranches.flatMap((b) => b.enum as string[]))];
        return { type: 'string', enum: mergedEnum, ...(desc ? { description: desc } : {}) };
      }
      return { type: baseType, ...(desc ? { description: desc } : {}) };
    }
    const preferred = sanitizedBranches.find((b) => b.type === 'string') ?? firstBranch;
    return desc && !preferred.description ? { ...preferred, description: desc } : preferred;
  }

  let rawType: string | undefined;
  if (Array.isArray(s.type)) {
    rawType = s.type.find((t: unknown) => typeof t === 'string' && t !== 'null');
  } else if (typeof s.type === 'string') {
    rawType = s.type;
  }
  if (!rawType) {
    if (s.properties) rawType = 'object';
    else if (s.items) rawType = 'array';
    else rawType = 'string';
  }

  if (rawType === 'object') {
    const props: Record<string, any> = {};
    if (s.properties && typeof s.properties === 'object' && !Array.isArray(s.properties)) {
      for (const [k, v] of Object.entries(s.properties)) {
        props[k] = sanitizeGeminiSchemaNode(v, false);
      }
    }
    if (Object.keys(props).length === 0) {
      if (isRoot) return { type: 'object', properties: {} };
      return { type: 'string', description: desc ? `${desc} (JSON object)` : 'JSON object' };
    }
    const required = Array.isArray(s.required)
      ? s.required.filter((r: unknown): r is string => typeof r === 'string' && r in props)
      : [];
    return {
      type: 'object',
      properties: props,
      ...(required.length > 0 ? { required } : {}),
      ...(desc ? { description: desc } : {}),
    };
  }

  if (rawType === 'array') {
    const itemSource = Array.isArray(s.items) ? s.items[0] : s.items;
    const items = itemSource ? sanitizeGeminiSchemaNode(itemSource, false) : { type: 'string' };
    return {
      type: 'array',
      items,
      ...(desc ? { description: desc } : {}),
    };
  }

  if (rawType === 'integer' || rawType === 'number' || rawType === 'boolean') {
    return {
      type: rawType,
      ...(desc ? { description: desc } : {}),
    };
  }

  const enumValues = Array.isArray(s.enum) && s.enum.length > 0 ? [...new Set(s.enum.map(String))] : undefined;
  return {
    type: 'string',
    ...(enumValues ? { enum: enumValues } : {}),
    ...(desc ? { description: desc } : {}),
  };
}

/**
 * Strips/converts JSON Schema constructs unsupported by Gemini's OpenAI
 * compatibility endpoint (`$schema`, `additionalProperties`, `const`, `oneOf`,
 * `propertyNames`, string length/pattern/format constraints, and empty objects).
 */
export function sanitizeGeminiToolSchema(schema: unknown): Record<string, any> | undefined {
  const sanitized = sanitizeGeminiSchemaNode(schema, true);
  if (sanitized.type === 'object' && (!sanitized.properties || Object.keys(sanitized.properties).length === 0)) {
    return undefined;
  }
  return sanitized;
}

export function toOpenAITools(tools: Anthropic.Tool[], useGeminiSchema = false): any[] {
  return tools.map((t) => {
    const rawParams = (t as any).input_schema || { type: 'object', properties: {} };
    const parameters = useGeminiSchema ? sanitizeGeminiToolSchema(rawParams) : rawParams;
    return {
      type: 'function',
      function: {
        name: t.name,
        description: (t as any).description || '',
        ...(parameters ? { parameters } : {}),
      },
    };
  });
}

/**
 * Anthropic message history → OpenAI chat messages.
 *   - string content passes through
 *   - assistant blocks → { content, tool_calls:[{id, function:{name, arguments}}] }
 *   - user tool_result blocks → one { role:'tool', tool_call_id, content } each
 */
function toOpenAIMessages(system: string, messages: Anthropic.MessageParam[], useGeminiSchema = false): any[] {
  const out: any[] = [];
  if (system) out.push({ role: 'system', content: system });

  for (const m of messages) {
    if (typeof m.content === 'string') {
      out.push({ role: m.role, content: m.content });
      continue;
    }
    const blocks = m.content as any[];

    if (m.role === 'assistant') {
      const text = blocks.filter((b) => b.type === 'text').map((b) => b.text).join('\n');
      const toolUses = blocks.filter((b) => b.type === 'tool_use');
      const msg: any = { role: 'assistant', content: text || null };
      if (toolUses.length > 0) {
        msg.tool_calls = toolUses.map((b, idx) => {
          const tc: any = {
            id: b.id,
            type: 'function',
            function: { name: b.name, arguments: JSON.stringify(b.input ?? {}) },
          };
          if (b.extra_content !== undefined) {
            tc.extra_content = b.extra_content;
          } else if (useGeminiSchema && idx === 0) {
            tc.extra_content = { google: { thought_signature: 'skip_thought_signature_validator' } };
          }
          return tc;
        });
      }
      out.push(msg);
    } else {
      const toolResults = blocks.filter((b) => b.type === 'tool_result');
      if (toolResults.length > 0) {
        for (const tr of toolResults) {
          out.push({ role: 'tool', tool_call_id: tr.tool_use_id, content: contentToString(tr.content) });
        }
      } else {
        const text = blocks.filter((b) => b.type === 'text').map((b) => b.text).join('\n');
        out.push({ role: 'user', content: text });
      }
    }
  }
  return out;
}

/**
 * Like toOpenAIMessages but for Ollama: tool results are matched by order/name,
 * not id, so we emit { role:'tool', content } without tool_call_id and pass
 * tool_calls arguments as objects (Ollama's native shape).
 */
function toOllamaMessages(system: string, messages: Anthropic.MessageParam[]): any[] {
  const out: any[] = [];
  if (system) out.push({ role: 'system', content: system });

  for (const m of messages) {
    if (typeof m.content === 'string') {
      out.push({ role: m.role, content: m.content });
      continue;
    }
    const blocks = m.content as any[];

    if (m.role === 'assistant') {
      const text = blocks.filter((b) => b.type === 'text').map((b) => b.text).join('\n');
      const toolUses = blocks.filter((b) => b.type === 'tool_use');
      const msg: any = { role: 'assistant', content: text || '' };
      if (toolUses.length > 0) {
        msg.tool_calls = toolUses.map((b) => ({
          function: { name: b.name, arguments: b.input ?? {} },
        }));
      }
      out.push(msg);
    } else {
      const toolResults = blocks.filter((b) => b.type === 'tool_result');
      if (toolResults.length > 0) {
        for (const tr of toolResults) {
          out.push({ role: 'tool', content: contentToString(tr.content) });
        }
      } else {
        const text = blocks.filter((b) => b.type === 'text').map((b) => b.text).join('\n');
        out.push({ role: 'user', content: text });
      }
    }
  }
  return out;
}

// Responses API uses flat function tools (no nested `function` wrapper).
function toResponsesTools(tools: Anthropic.Tool[]): any[] {
  return tools.map((t) => ({
    type: 'function',
    name: t.name,
    description: (t as any).description || '',
    // Shared tools include optional fields and manifest-defined dictionaries.
    // Preserve that contract instead of letting Responses normalize it to
    // strict mode. The host still validates arguments before executing tools.
    strict: false,
    parameters: (t as any).input_schema || { type: 'object', properties: {} },
  }));
}

/**
 * Anthropic message history → Responses API `input` items.
 *   - string content → { role, content }
 *   - assistant text → message item; assistant tool_use → function_call items
 *   - user tool_result → function_call_output items (matched by call_id)
 */
function toResponsesInput(messages: Anthropic.MessageParam[]): any[] {
  const out: any[] = [];
  for (const m of messages) {
    if (typeof m.content === 'string') {
      out.push({ role: m.role, content: m.content });
      continue;
    }
    const blocks = m.content as any[];

    if (m.role === 'assistant') {
      const text = blocks.filter((b) => b.type === 'text').map((b) => b.text).join('\n');
      if (text) out.push({ role: 'assistant', content: text });
      for (const b of blocks.filter((b) => b.type === 'tool_use')) {
        out.push({ type: 'function_call', call_id: b.id, name: b.name, arguments: JSON.stringify(b.input ?? {}) });
      }
    } else {
      const toolResults = blocks.filter((b) => b.type === 'tool_result');
      if (toolResults.length > 0) {
        for (const tr of toolResults) {
          out.push({ type: 'function_call_output', call_id: tr.tool_use_id, output: contentToString(tr.content) });
        }
      } else {
        const text = blocks.filter((b) => b.type === 'text').map((b) => b.text).join('\n');
        out.push({ role: 'user', content: text });
      }
    }
  }
  return out;
}

function contentToString(c: any): string {
  if (typeof c === 'string') return c;
  if (Array.isArray(c)) {
    return c.map((b: any) => (typeof b === 'string' ? b : b.text ?? JSON.stringify(b))).join('\n');
  }
  return JSON.stringify(c ?? '');
}

// ─── Response translation ───

function fromOpenAIMessage(message: any): Anthropic.ContentBlock[] {
  const blocks: any[] = [];
  if (message?.content) blocks.push({ type: 'text', text: message.content });
  (message?.tool_calls ?? []).forEach((tc: any, idx: number) => {
    const rawArgs = tc.function?.arguments;
    const input =
      typeof rawArgs === 'string'
        ? safeParse(rawArgs || '{}')
        : rawArgs && typeof rawArgs === 'object'
          ? rawArgs
          : {};
    const extraContent = tc.extra_content ?? (idx === 0 ? message?.extra_content : undefined);
    blocks.push({
      type: 'tool_use',
      id: tc.id || `call_${blocks.length}`,
      name: tc.function?.name,
      input,
      ...(extraContent !== undefined ? { extra_content: extraContent } : {}),
    });
  });
  if (blocks.length === 0) blocks.push({ type: 'text', text: '' });
  return blocks as Anthropic.ContentBlock[];
}

function fromResponsesOutput(data: any): Anthropic.ContentBlock[] {
  const blocks: any[] = [];
  for (const item of data.output ?? []) {
    if (item.type === 'message') {
      const text = (item.content ?? [])
        .filter((c: any) => c.type === 'output_text')
        .map((c: any) => c.text)
        .join('');
      if (text) blocks.push({ type: 'text', text });
    } else if (item.type === 'function_call') {
      let input: unknown;
      try { input = JSON.parse(item.arguments); }
      catch { throw new Error('AI provider returned an invalid tool call; retry the request.'); }
      if (!input || typeof input !== 'object' || Array.isArray(input)
        || typeof item.call_id !== 'string' || !item.call_id
        || typeof item.name !== 'string' || !item.name) {
        throw new Error('AI provider returned an invalid tool call; retry the request.');
      }
      blocks.push({ type: 'tool_use', id: item.call_id, name: item.name, input });
    }
  }
  if (blocks.length === 0) blocks.push({ type: 'text', text: '' });
  return blocks as Anthropic.ContentBlock[];
}

function fromOllamaMessage(message: any): Anthropic.ContentBlock[] {
  const blocks: any[] = [];
  if (message?.content) blocks.push({ type: 'text', text: message.content });
  (message?.tool_calls ?? []).forEach((tc: any, i: number) => {
    // Ollama returns arguments as an object (not a JSON string) and gives no id.
    const args = tc.function?.arguments;
    const input = typeof args === 'string' ? safeParse(args) : args ?? {};
    blocks.push({ type: 'tool_use', id: `call_${i}`, name: tc.function?.name, input });
  });
  if (blocks.length === 0) blocks.push({ type: 'text', text: '' });
  return blocks as Anthropic.ContentBlock[];
}

function safeParse(s: string): any {
  try {
    return JSON.parse(s);
  } catch {
    return {};
  }
}

function mapFinishReason(finish: string | undefined | null): string {
  switch (finish) {
    case 'tool_calls':
      return 'tool_use';
    case 'stop':
      return 'end_turn';
    case 'length':
      return 'max_tokens';
    default:
      return finish || 'end_turn';
  }
}
