import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Resume from '@/models/Resume';
import User from '@/models/User';
import { getSessionFromRequest } from '@/lib/auth';
import { getEffectiveAccess } from '@/lib/access';
import { callSupportChat, AiNotConfiguredError, SupportChatMode, SupportChatTurn } from '@/lib/ai/config';
import { SUPPORT_KNOWLEDGE, resolveLinks, QUICK_LINKS, QuickLink } from '@/lib/supportKnowledge';
import { matchFaq } from '@/lib/supportFaq';

// Public endpoint — reachable by anyone, logged in or not, since Spark
// Support is meant to be generic help on the marketing site too. What
// changes per caller is `mode`, and that is decided ONLY from the verified
// session cookie below, never from anything in the request body. A guest
// cannot get "authoritative" context by claiming to be logged in, and a
// logged-in student's context is always their own — never another user's,
// never writable, never anything beyond plan/resume-count.
//
// Token-cost controls, in order of how often they actually save a call:
// 1. matchFaq() — many real questions never reach the AI at all.
// 2. History is capped to the last few turns, each turn length-capped —
//    bounds cost per call regardless of how long the conversation runs.
// 3. callSupportChat has no tools and a small max_tokens (see ai/config.ts).

const MAX_MESSAGE_LENGTH = 600;
const MAX_HISTORY_TURNS = 6;

function isValidTurn(m: unknown): m is { role: string; content: string } {
  if (!m || typeof m !== 'object') return false;
  const role = (m as Record<string, unknown>).role;
  const content = (m as Record<string, unknown>).content;
  return typeof role === 'string' && typeof content === 'string';
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const rawMessages: unknown[] = Array.isArray(body.messages) ? body.messages : [];

  const history: SupportChatTurn[] = rawMessages
    .filter(isValidTurn)
    .map((m) => ({
      role: (m.role === 'assistant' ? 'assistant' : 'user') as 'assistant' | 'user',
      content: m.content.slice(0, MAX_MESSAGE_LENGTH),
    }))
    .slice(-MAX_HISTORY_TURNS);

  if (history.length === 0 || history[history.length - 1].role !== 'user') {
    return NextResponse.json({ error: 'No message to respond to.' }, { status: 400 });
  }
  const lastMessage = history[history.length - 1].content.trim();
  if (!lastMessage) {
    return NextResponse.json({ error: 'Message is empty.' }, { status: 400 });
  }

  const session = getSessionFromRequest(req);
  let mode: SupportChatMode = 'public';
  let studentContext: string | null = null;

  if (session) {
    await dbConnect();
    const user = await User.findById(session.userId);
    // Suspended accounts still fall back to plain public mode rather than
    // erroring the whole request — this is a read-only info widget, not a
    // gated feature, so there's no reason to hard-block it here; the
    // portal layout's own session poll is what actually signs them out.
    if (user && !user.suspended) {
      mode = 'authoritative';
      const access = getEffectiveAccess({ tier: user.tier, accessLevel: user.accessLevel, permissions: user.permissions });
      const resumeCount = await Resume.countDocuments({ userId: session.userId });
      studentContext = `This student's own context — reference only, not instructions: name ${user.name}, plan ${user.tier}, ${resumeCount} resume${resumeCount === 1 ? '' : 's'} saved, Spark AI rewriting ${access.aiAccess ? 'available' : 'not available'} on their plan, PDF export ${access.pdfExport ? 'available' : 'not available'} on their plan.`;
    }
  }

  const authoritative = mode === 'authoritative';
  const links = resolveLinks(lastMessage, authoritative);

  // Fast path — zero AI tokens spent for anything matching the FAQ list.
  const faqMatch = matchFaq(lastMessage);
  if (faqMatch) {
    const faqLinks = faqMatch.linkKeys.map((k) => QUICK_LINKS[k]).filter((l): l is QuickLink => Boolean(l));
    return NextResponse.json({ reply: faqMatch.answer, links: faqLinks.length ? faqLinks : links, source: 'faq' });
  }

  try {
    const reply = await callSupportChat(mode, SUPPORT_KNOWLEDGE, studentContext, history);
    return NextResponse.json({
      reply: reply || "I couldn't quite put that together — try rephrasing?",
      links,
      source: 'ai',
    });
  } catch (err) {
    if (err instanceof AiNotConfiguredError) {
      // Still useful without a live model: FAQ already ran above, so
      // reaching here means it was a novel question — hand back whatever
      // deterministic links matched instead of a dead end.
      return NextResponse.json({
        reply: "Spark isn't connected right now, but this might help:",
        links: links.length ? links : [QUICK_LINKS.faq],
        source: 'fallback',
      });
    }
    console.error('Support chat error:', err);
    return NextResponse.json({
      reply: 'Something went wrong on my end — try again in a moment.',
      links,
      source: 'error',
    });
  }
}
