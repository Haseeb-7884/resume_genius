import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import { getSessionFromRequest } from '@/lib/auth';
import { analyzeText } from '@/lib/ai/ruleEngine';
import { callAiModel, AiNotConfiguredError } from '@/lib/ai/config';

// Route contract for the "Spark" AI rewrite feature — Phase 0 groundwork
// only. No model is hosted yet (Phase 1), so `mode: 'generative'` always
// resolves to a graceful "not available yet" response instead of pretending
// to work, and never charges a credit for it.
//
// mode: 'rules' (default) — the free, instant rule-based pass. Meant to run
// on every blur/save, not just on demand. Never touches credits.
//
// mode: 'generative' — the escalation path that would call the actual
// model once one exists. Requires credits > 0, checked fresh from the
// database (same reasoning as every other access check in this app: a
// 7-day-old JWT can't be trusted for something that spends a limited,
// countable resource).
export async function POST(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const { text, mode = 'rules', maxTokens } = body as { text?: string; mode?: 'rules' | 'generative'; maxTokens?: number };

  if (!text || typeof text !== 'string') {
    return NextResponse.json({ error: 'A "text" field is required' }, { status: 400 });
  }

  const suggestions = analyzeText(text);

  if (mode !== 'generative') {
    return NextResponse.json({ suggestions, rewritten: null });
  }

  await dbConnect();
  const user = await User.findById(session.userId);
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  if ((user.aiCredits?.remaining ?? 0) <= 0) {
    return NextResponse.json(
      { error: 'Out of AI credits', code: 'NO_CREDITS', suggestions },
      { status: 402 }
    );
  }

  try {
    const rewritten = await callAiModel(text, typeof maxTokens === 'number' ? maxTokens : undefined);

    user.aiCredits.remaining -= 1;
    user.aiCredits.used += 1;
    await user.save();

    return NextResponse.json({ suggestions, rewritten, creditsRemaining: user.aiCredits.remaining });
  } catch (err) {
    if (err instanceof AiNotConfiguredError) {
      // Expected right now — no model is hosted yet. No credit is charged
      // since nothing actually ran; the rule-based suggestions still go
      // back so the caller isn't left with nothing.
      return NextResponse.json({
        suggestions,
        rewritten: null,
        error: "AI rewriting isn't available yet — coming soon.",
        code: 'AI_NOT_CONFIGURED',
      });
    }
    console.error('AI rewrite error:', err);
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
