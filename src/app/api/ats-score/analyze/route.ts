import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import { getSessionFromRequest } from '@/lib/auth';
import { getEffectiveAccess } from '@/lib/access';
import { extractTextFromDocx } from '@/lib/docxText';
import { computeAtsScore, getFieldOption, MIN_WORD_COUNT } from '@/lib/atsScoring';
import { analyzeResumeForAts, AiNotConfiguredError } from '@/lib/ai/config';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';

// Public route — no login required, by design (see conversation: the free
// score + 1-2 insights is meant to work for an anonymous visitor as a
// funnel into creating an account and upgrading). What IS gated behind a
// real session is how much of the result comes back: `unlocked` is decided
// here, server-side, from the verified session cookie — never from
// anything the client sends — and everything past the free slice is
// simply never included in the response, not just hidden in the UI.

const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2MB — plenty for a text resume
const FREE_INSIGHT_COUNT = 2;
const ANON_RATE_LIMIT = 8;
const ANON_RATE_WINDOW_MS = 60 * 60 * 1000; // 8 analyses/hour/IP for anyone not on a plan that unlocks this

export async function POST(req: NextRequest) {
  const session = getSessionFromRequest(req);
  let unlocked = false;

  if (session) {
    await dbConnect();
    const user = await User.findById(session.userId);
    if (user && !user.suspended) {
      unlocked = getEffectiveAccess({ tier: user.tier, accessLevel: user.accessLevel, permissions: user.permissions }).atsFullInsights;
    }
  }

  // Only rate-limit callers who aren't already paying for unlimited use —
  // an anonymous visitor or a free/standard account shares the same IP
  // bucket; a premium account (the common case while testing this feature)
  // skips it entirely.
  if (!unlocked) {
    const ip = getClientIp(req);
    if (!checkRateLimit(`ats:${ip}`, ANON_RATE_LIMIT, ANON_RATE_WINDOW_MS)) {
      return NextResponse.json({ error: "You've hit the limit for this free tool for now — try again in a bit, or create an account." }, { status: 429 });
    }
  }

  const formData = await req.formData().catch(() => null);
  if (!formData) return NextResponse.json({ error: 'Invalid upload.' }, { status: 400 });

  const file = formData.get('file');
  const fieldValue = String(formData.get('field') || 'other');

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'A resume file is required.' }, { status: 400 });
  }
  if (file.size > MAX_FILE_BYTES) {
    return NextResponse.json({ error: 'File is too large — please keep it under 2MB.' }, { status: 400 });
  }
  const isDocx =
    file.name.toLowerCase().endsWith('.docx') ||
    file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  if (!isDocx) {
    return NextResponse.json({ error: 'Only .docx files are supported right now — export your resume from Word (or Google Docs) as .docx and try again.' }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const text = await extractTextFromDocx(buffer);
  const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
  if (wordCount < MIN_WORD_COUNT) {
    return NextResponse.json({
      error: "Couldn't find enough text in this file to analyze — make sure it's a real resume, not a mostly-blank or image-based document.",
    }, { status: 422 });
  }

  const field = getFieldOption(fieldValue);
  const result = computeAtsScore(text, field.value);

  let aiInsights: string[] = [];
  let aiUnavailable = false;
  try {
    const flaggedSummary = result.deterministicInsights.slice(0, 5).join(' | ');
    const aiResult = await analyzeResumeForAts(field.label, text, flaggedSummary);
    aiInsights = aiResult.insights;
  } catch (err) {
    if (err instanceof AiNotConfiguredError) {
      aiUnavailable = true;
    } else {
      console.error('ATS insight AI error:', err);
    }
  }

  // AI insights lead the list — that's the "Spark touch" the free tier is
  // meant to preview — with the (larger) deterministic pool filling the
  // rest, which is what stays behind the unlock.
  const allInsights = [...aiInsights, ...result.deterministicInsights];
  const visibleInsights = unlocked ? allInsights : allInsights.slice(0, FREE_INSIGHT_COUNT);
  const lockedCount = unlocked ? 0 : Math.max(0, allInsights.length - FREE_INSIGHT_COUNT);

  return NextResponse.json({
    score: result.score,
    field: field.value,
    fieldLabel: field.label,
    insights: visibleInsights,
    lockedCount,
    unlocked,
    aiUnavailable,
    // Full diagnostic breakdown is itself a form of "insight" — kept out of
    // the response entirely for a locked result, not just hidden in the UI.
    breakdown: unlocked ? result.breakdown : null,
    matchedKeywords: unlocked ? result.matchedKeywords : null,
    missingKeywords: unlocked ? result.missingKeywords : null,
  });
}
