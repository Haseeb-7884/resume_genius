import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import { getSessionFromRequest } from '@/lib/auth';
import { getEffectiveAccess } from '@/lib/access';
import { callAiModel, AiNotConfiguredError } from '@/lib/ai/config';

// Premium-only (atsFullInsights), and deliberately NOT a new AI capability:
// this calls callAiModel with nothing but the raw section text — the exact
// same shape the resume editor's already-shipped "rewrite this bullet"
// feature uses (see /api/ai/rewrite) — rather than a variant prompt. Its
// system prompt already asks for a same-length, stronger, ATS-friendly
// rewrite, so no extra field-context wrapper is added here: doing that
// would break its "same length as input, no preamble" contract by giving
// it an extra line to (mis)rewrite. Same proven model, same short-output
// budget, same aiCredits ledger so usage stays metered exactly like the
// existing feature.
const MAX_SECTION_LENGTH = 600;

export async function POST(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const { section } = body as { section?: string };

  if (!section || typeof section !== 'string' || !section.trim()) {
    return NextResponse.json({ error: 'A resume section to improve is required.' }, { status: 400 });
  }

  await dbConnect();
  const user = await User.findById(session.userId);
  if (!user || user.suspended) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const access = getEffectiveAccess({ tier: user.tier, accessLevel: user.accessLevel, permissions: user.permissions });
  if (!access.atsFullInsights) {
    return NextResponse.json({ error: 'Auto-correct is a Premium feature.', code: 'PREMIUM_REQUIRED' }, { status: 403 });
  }

  if ((user.aiCredits?.remaining ?? 0) <= 0) {
    return NextResponse.json({ error: 'Out of AI credits.', code: 'NO_CREDITS' }, { status: 402 });
  }

  const trimmedSection = section.trim().slice(0, MAX_SECTION_LENGTH);

  try {
    const rewritten = await callAiModel(trimmedSection, 100);

    user.aiCredits.remaining -= 1;
    user.aiCredits.used += 1;
    await user.save();

    return NextResponse.json({ rewritten, creditsRemaining: user.aiCredits.remaining });
  } catch (err) {
    if (err instanceof AiNotConfiguredError) {
      return NextResponse.json({ error: "Spark isn't connected yet.", code: 'AI_NOT_CONFIGURED' }, { status: 503 });
    }
    console.error('ATS auto-correct error:', err);
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
