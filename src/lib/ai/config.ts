// Single chokepoint for every AI-related call in the app. Nothing outside
// this file should ever construct a request to a model directly — that's
// the "Spark" architecture decision: switching providers later means
// changing this file only, not hunting through every route that touches AI.
//
// Currently wired to Groq (console.groq.com — fast open-source model
// hosting, genuinely free-tier, OpenAI-compatible API). Not to be confused
// with xAI's "Grok" — different company, different API, different pricing
// (xAI's is paid-only, no free tier). Easy to point at a different
// OpenAI-compatible provider later: only GROQ_BASE_URL/GROQ_MODEL below
// would need to change.

export const GROQ_API_KEY = process.env.GROQ_API_KEY || '';
export const GROQ_BASE_URL = process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1';
// llama-3.3-70b-versatile is the larger, better-quality free-tier model:
// https://console.groq.com/docs/models. Swap to llama-3.1-8b-instant via
// env var alone if speed/free-tier rate limits matter more than quality.
export const GROQ_MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';

export const AI_MODEL_AVAILABLE = Boolean(GROQ_API_KEY);

// A single-sentence rewrite needs ~40-80 tokens out, never a full
// paragraph — keeps calls small and fast, since Groq's free tier is
// rate-limited per-minute (see project notes), not unlimited. Callers with
// multi-line content (several bullets at once) can pass a higher cap to
// callAiModel, up to AI_MAX_OUTPUT_TOKENS_CEILING.
export const AI_MAX_OUTPUT_TOKENS = 80;
export const AI_MAX_OUTPUT_TOKENS_CEILING = 300;

export class AiNotConfiguredError extends Error {
  constructor() {
    super('AI_MODEL_NOT_CONFIGURED');
    this.name = 'AiNotConfiguredError';
  }
}

// Narrow, single-purpose system prompt — Spark only ever rewrites one
// piece of resume text at a time. Never a general chatbot, never an
// open-ended conversation, which would be much harder to cap and predict.
const SPARK_SYSTEM_PROMPT = `You are Spark, ResumeGenius's resume-writing assistant. Rewrite the given text to be stronger, more specific, and ATS-friendly.
Rules:
- Output only the rewritten text — no preamble, quotes, or markdown.
- Same length as the input; this is a rewrite, not an expansion.
- Multi-line input (one bullet per line): output the same number of lines, each rewritten, same order, no bullet characters, separated by newlines.
- Prefer active voice and specific verbs ("led", "built", "cut") over weak ones ("helped", "worked on", "was responsible for").
- Never invent facts, numbers, companies, titles, or dates not implied by the input.
- Match a professional resume's tone, not marketing copy.`;

// Narrow, single-purpose call — one fully-formed input in, one rewritten
// string out. Never an open-ended chat interface. `maxTokens` lets a
// caller with multi-line content (several bullets) ask for more room,
// clamped server-side to AI_MAX_OUTPUT_TOKENS_CEILING regardless of what's
// requested.
export async function callAiModel(prompt: string, maxTokens: number = AI_MAX_OUTPUT_TOKENS): Promise<string> {
  if (!AI_MODEL_AVAILABLE) {
    throw new AiNotConfiguredError();
  }

  const cappedTokens = Math.max(1, Math.min(maxTokens, AI_MAX_OUTPUT_TOKENS_CEILING));

  const res = await fetch(`${GROQ_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: [
        { role: 'system', content: SPARK_SYSTEM_PROMPT },
        { role: 'user', content: prompt },
      ],
      max_tokens: cappedTokens,
      temperature: 0.4,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`AI_MODEL_REQUEST_FAILED (${res.status}): ${body.slice(0, 300)}`);
  }

  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  return typeof text === 'string' ? text.trim() : '';
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string | null;
  tool_calls?: { id: string; type: 'function'; function: { name: string; arguments: string } }[];
  tool_call_id?: string;
  // Required on role:"tool" messages per Groq's own tool-use docs — omitting
  // it was causing tool results to be misread/rejected.
  name?: string;
}

// Separate from callAiModel above: this is the tool-calling path used only
// by the admin Spark assistant (see src/lib/ai/adminTools.ts). Still the
// same chokepoint file, same provider, same API key — just a different
// request shape (tools + full message history instead of one prompt in,
// one string out).
export async function callGroqChatWithTools(
  messages: ChatMessage[],
  tools: Record<string, unknown>[]
): Promise<ChatMessage> {
  if (!AI_MODEL_AVAILABLE) {
    throw new AiNotConfiguredError();
  }

  const res = await fetch(`${GROQ_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages,
      tools,
      tool_choice: 'auto',
      temperature: 0.2,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`AI_MODEL_REQUEST_FAILED (${res.status}): ${body.slice(0, 300)}`);
  }

  const data = await res.json();
  return data?.choices?.[0]?.message ?? { role: 'assistant', content: '' };
}
