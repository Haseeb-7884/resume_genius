// Zero-token fast path for the Spark Support widget. Common questions get
// answered from this fixed list — no AI call at all — before falling
// through to the real model in /api/support/chat. This is the main lever
// for "optimize AI token usage": in practice most visitor questions are
// some variant of "how much does it cost" / "what templates are there" /
// "is it free", and none of those need a live model call to answer well.
//
// Matching is deliberately simple keyword scoring, not fuzzy/AI matching —
// keeps this file itself free of any AI dependency, and easy to extend by
// just adding entries.

import { STANDARD_PRICE_LABEL, PREMIUM_PRICE_LABEL, BILLING_PERIOD } from '@/lib/pricing';
import { TEMPLATES } from '@/lib/templates';

export interface FaqEntry {
  id: string;
  keywords: string[];
  answer: string;
  linkKeys: string[];
}

export const FAQ_ENTRIES: FaqEntry[] = [
  {
    id: 'pricing',
    keywords: ['price', 'prices', 'pricing', 'cost', 'how much', 'plans'],
    answer: `There are 3 plans: Free ($0 — Minimal template, unlimited Word exports, and the ATS Score Checker), Standard (${STANDARD_PRICE_LABEL} ${BILLING_PERIOD} — adds the Executive and Modern templates plus Spark AI rewriting), and Premium (${PREMIUM_PRICE_LABEL} ${BILLING_PERIOD} — adds Build with Profile, PDF export, and the full ATS insights breakdown with Spark auto-correct). See the full feature comparison at /#pricing.`,
    linkKeys: ['pricing'],
  },
  {
    id: 'is-it-free',
    keywords: ['is it free', 'free plan', 'free tier', 'no cost', 'without paying'],
    answer: 'Yes — the Free plan costs nothing: the Minimal template, unlimited resumes, and unlimited Word document exports, no credit card required.',
    linkKeys: ['register'],
  },
  {
    id: 'templates',
    keywords: ['template', 'templates', 'which design', 'layout options'],
    answer: `There are 3 templates: ${TEMPLATES.map((t) => `${t.name} — ${t.description}`).join('; ')}. Minimal is available on every plan; Executive and Modern unlock on Standard and Premium.`,
    linkKeys: ['templates'],
  },
  {
    id: 'ats',
    keywords: ['ats', 'applicant tracking', 'beat the bots', 'get parsed'],
    answer: 'ATS (Applicant Tracking System) software scans resumes for structure and keywords before a person ever sees them. ResumeGenius templates use formatting these systems can reliably parse, instead of layouts that often get scrambled or rejected.',
    linkKeys: ['faq'],
  },
  {
    id: 'spark-ai',
    keywords: ['what is spark', 'spark ai', 'who are you', 'are you ai'],
    answer: "I'm Spark, ResumeGenius's AI assistant. On the resume editor, Spark can rewrite a summary or bullet point to sound stronger and more specific (Standard and Premium plans). Here, I'm the same assistant answering questions about the product — I can't make account changes myself, only point you to the right place to make them.",
    linkKeys: [],
  },
  {
    id: 'export-formats',
    keywords: ['export', 'download', 'pdf', 'word document', '.docx'],
    answer: 'Every plan can export a Word (.docx) document. PDF export is a Premium-only feature.',
    linkKeys: ['pricing'],
  },
  {
    id: 'payment-methods',
    keywords: ['payment method', 'how do i pay', 'jazzcash', 'easypaisa', 'nayapay', 'sadapay', 'bank transfer'],
    answer: "Checkout supports Easypaisa, JazzCash, card (Visa/Mastercard — including NayaPay and SadaPay debit cards), and bank transfer. It's currently running in test mode, so no live charge happens yet.",
    linkKeys: ['pricing'],
  },
  {
    id: 'password-reset',
    keywords: ['forgot password', 'reset password', 'reset my password', "can't log in", 'cant log in', 'locked out'],
    answer: "There's no self-serve password reset built yet — that's a known gap. For now the account owner would need to help directly.",
    linkKeys: ['login'],
  },
  {
    id: 'build-with-profile',
    keywords: ['build with profile', 'reuse my info', 'fill once'],
    answer: 'Build with Profile lets you fill your info once and reuse it across every resume you create — it\'s a Premium feature.',
    linkKeys: ['pricing'],
  },
];

export interface FaqMatch {
  answer: string;
  linkKeys: string[];
}

// Highest-scoring entry wins; ties or a zero score fall through to the real
// AI call in the caller. A cheap `includes()` scan per entry — this list
// stays small by design, so there's no real cost to checking all of them.
export function matchFaq(message: string): FaqMatch | null {
  const lower = message.toLowerCase().trim();
  if (!lower) return null;

  let best: FaqEntry | null = null;
  let bestScore = 0;
  let tie = false;

  for (const entry of FAQ_ENTRIES) {
    const score = entry.keywords.reduce((acc, kw) => acc + (lower.includes(kw) ? 1 : 0), 0);
    if (score > bestScore) {
      best = entry;
      bestScore = score;
      tie = false;
    } else if (score > 0 && score === bestScore) {
      tie = true;
    }
  }

  if (!best || bestScore === 0 || tie) return null;
  return { answer: best.answer, linkKeys: best.linkKeys };
}
