import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/adminGuard';
import { callGroqChatWithTools, AiNotConfiguredError, ChatMessage } from '@/lib/ai/config';
import { ADMIN_TOOL_DEFINITIONS, WRITE_TOOL_NAMES, runReadTool, previewWriteTool } from '@/lib/ai/adminTools';

// Orchestrates the admin Spark assistant's tool-calling loop. Read-only
// tools (list_users, get_stats, etc.) execute immediately and their
// results get fed back to the model so it can answer in plain language.
// The moment the model asks for a WRITE tool — anything that changes
// data — the loop stops immediately and returns a preview instead of
// executing. Nothing state-changing ever runs from this route; only
// /api/admin/spark-chat/execute (called after an explicit confirm click)
// actually performs a write action.
const SYSTEM_PROMPT = `You are Spark, the ResumeGenius admin assistant. Use tools to look up data or draft changes. Write tools only draft a change for the admin to confirm — call them normally, don't refuse because you "can't execute it yourself".
Rules:
- One user per write action. If a request could match more than one person (e.g. "premium users", "everyone on medium access") or doesn't name someone specific, call list_users first and ask the admin to pick one from the results — never guess or invent an email, name, or ID.
- Never claim something is done unless a tool result confirms it.
- Be concise.`;

const MAX_LOOP_ITERATIONS = 4;

interface ToolCall {
  id: string;
  type: 'function';
  function: { name: string; arguments: string };
}

function parseArgs(raw: string | undefined): Record<string, unknown> {
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

export async function POST(req: NextRequest) {
  const check = await requireAdmin(req);
  if (check.error) return check.error;

  const body = await req.json().catch(() => ({}));
  const history: ChatMessage[] = Array.isArray(body.messages) ? body.messages : [];

  let convo: ChatMessage[] = [{ role: 'system', content: SYSTEM_PROMPT }, ...history];

  try {
    for (let i = 0; i < MAX_LOOP_ITERATIONS; i++) {
      const message = await callGroqChatWithTools(convo, ADMIN_TOOL_DEFINITIONS);
      const toolCalls = (message.tool_calls || []) as ToolCall[];

      if (toolCalls.length === 0) {
        return NextResponse.json({ assistantText: message.content || '', pendingActions: [] });
      }

      const writeCalls = toolCalls.filter((tc) => (WRITE_TOOL_NAMES as readonly string[]).includes(tc.function.name));

      if (writeCalls.length > 0) {
        const pendingActions = [];
        for (const tc of writeCalls) {
          const args = parseArgs(tc.function.arguments);
          try {
            const preview = await previewWriteTool(tc.function.name, args);
            pendingActions.push({ id: tc.id, tool: tc.function.name, args, preview, error: null });
          } catch (err) {
            pendingActions.push({
              id: tc.id,
              tool: tc.function.name,
              args,
              preview: null,
              error: err instanceof Error ? err.message : 'Could not prepare this action.',
            });
          }
        }
        return NextResponse.json({ assistantText: message.content || null, pendingActions });
      }

      // Every call this round was read-only — execute now and loop back
      // with the results so the model can give a real answer.
      convo = [...convo, { role: 'assistant', content: message.content, tool_calls: toolCalls }];
      for (const tc of toolCalls) {
        const args = parseArgs(tc.function.arguments);
        let result: unknown;
        try {
          result = await runReadTool(tc.function.name, args);
        } catch (err) {
          result = { error: err instanceof Error ? err.message : 'Tool failed' };
        }
        convo = [...convo, { role: 'tool', tool_call_id: tc.id, name: tc.function.name, content: JSON.stringify(result) }];
      }
    }

    return NextResponse.json({
      assistantText: "That took more steps than I'm allowed in one go — try breaking it into a smaller request.",
      pendingActions: [],
    });
  } catch (err) {
    if (err instanceof AiNotConfiguredError) {
      return NextResponse.json({
        assistantText: "Spark isn't connected yet — add a GROQ_API_KEY to enable the assistant.",
        pendingActions: [],
        code: 'AI_NOT_CONFIGURED',
      });
    }
    console.error('Admin Spark chat error:', err);
    return NextResponse.json({ error: 'Something went wrong talking to Spark.' }, { status: 500 });
  }
}
