import { z } from 'zod';

export const DEFAULT_FOLIE_OPENAI_MODEL = 'gpt-5.6-sol';

export const AI_PROVIDERS = ['anthropic', 'openai', 'openrouter', 'gemini', 'deepseek', 'ollama'] as const;

/** Provider-specific support is checked by the provider; the host validates a bounded token. */
export const ModelRouteSchema = z.object({
  provider: z.enum(AI_PROVIDERS),
  model: z.string().trim().min(1),
  baseUrl: z.string().optional(),
  reasoning_effort: z.string().trim().min(1).max(32).regex(/^[a-z][a-z0-9_-]*$/).optional(),
}).superRefine((route, ctx) => {
  if (route.provider === 'openai' && /^gpt-6\.1-sol(?:-|$)/i.test(route.model)
    && route.reasoning_effort && !['low', 'medium', 'high', 'xhigh', 'max'].includes(route.reasoning_effort)) {
    ctx.addIssue({ code: 'custom', path: ['reasoning_effort'], message: 'GPT-6.1 Sol supports low, medium, high, xhigh or max reasoning effort.' });
  }
});

export type ModelRoute = z.infer<typeof ModelRouteSchema>;
