// Shared facts + navigation for the Spark Support chat widget (see
// src/components/SparkSupportWidget.tsx, /api/support/chat). Kept in one
// small file so the AI system prompt, the deterministic FAQ engine, and the
// quick-link resolver all describe the exact same product — no separate
// copies of "what plans exist" or "what templates exist" to drift apart.
//
// Deliberately NOT reading live from the database here — plans, templates,
// and nav routes are static/structural facts, not per-user data. Anything
// that genuinely varies per user (their own resume count, their own tier)
// is fetched separately, server-side, only for the authoritated/logged-in
// case — see /api/support/chat.

import { STANDARD_PRICE_LABEL, PREMIUM_PRICE_LABEL, BILLING_PERIOD } from '@/lib/pricing';
import { TEMPLATES } from '@/lib/templates';

// A compact block of ground-truth product facts, injected into the AI
// system prompt so it answers from real data instead of guessing —
// intentionally short (this is the single biggest lever on token cost,
// since it's sent on every single AI call).
export const SUPPORT_KNOWLEDGE = `ResumeGenius: build an ATS-optimized resume, export as Word (all plans) or PDF (Premium only).
Plans: Free ($0, Minimal template, unlimited Word exports). Standard (${STANDARD_PRICE_LABEL} ${BILLING_PERIOD}, adds Executive + Modern templates, Spark AI rewriting on resume fields). Premium (${PREMIUM_PRICE_LABEL} ${BILLING_PERIOD}, adds Build with Profile reuse feature + PDF export).
Templates: ${TEMPLATES.map((t) => `${t.name} (${t.description})`).join('; ')}.
Payment methods at checkout: Easypaisa, JazzCash, card (Visa/Mastercard), bank transfer — currently in test mode, no live charges yet.
No password-reset flow exists yet. No live human support inbox exists yet.`;

export interface QuickLink {
  key: string;
  label: string;
  href: string;
}

// Every link the widget is allowed to suggest. The AI never invents a URL —
// it only ever gets links from this fixed set, resolved deterministically
// below from keywords in the user's message. That's both cheaper (no need
// to ask the model to produce structured link data) and safer (no
// hallucinated or injected URLs can ever reach the user).
export const QUICK_LINKS: Record<string, QuickLink> = {
  templates: { key: 'templates', label: 'Browse templates', href: '/#templates' },
  pricing: { key: 'pricing', label: 'See pricing', href: '/#pricing' },
  faq: { key: 'faq', label: 'Read the FAQ', href: '/#faq' },
  register: { key: 'register', label: 'Create a free account', href: '/register' },
  login: { key: 'login', label: 'Log in', href: '/login' },
  dashboard: { key: 'dashboard', label: 'Go to your dashboard', href: '/dashboard' },
  account: { key: 'account', label: 'Manage your plan', href: '/account' },
  profile: { key: 'profile', label: 'Edit your profile', href: '/profile' },
  upgradeStandard: { key: 'upgradeStandard', label: 'Upgrade to Standard', href: '/checkout?plan=standard' },
  upgradePremium: { key: 'upgradePremium', label: 'Upgrade to Premium', href: '/checkout?plan=premium' },
};

// keyword -> link key. Checked in order; a message can match more than one
// group. `authoritativeOnly`/`publicOnly` groups only apply to logged-in vs
// guest chats respectively, so a guest never gets sent to /dashboard and a
// logged-in student never gets pushed back through /register.
const LINK_RULES: { keywords: string[]; key: string; publicOnly?: boolean; authoritativeOnly?: boolean }[] = [
  { keywords: ['template', 'templates', 'minimal', 'executive', 'modern', 'design', 'layout'], key: 'templates' },
  { keywords: ['faq', 'frequently asked'], key: 'faq' },
  { keywords: ['sign up', 'signup', 'register', 'create an account', 'create account', 'get started'], key: 'register', publicOnly: true },
  { keywords: ['log in', 'login', 'sign in'], key: 'login', publicOnly: true },
  { keywords: ['profile'], key: 'profile', authoritativeOnly: true },
  { keywords: ['my resume', 'my resumes', 'dashboard', 'new resume'], key: 'dashboard', authoritativeOnly: true },
  { keywords: ['upgrade', 'account', 'billing', 'my plan', 'change plan'], key: 'account', authoritativeOnly: true },
  { keywords: ['price', 'prices', 'pricing', 'cost', 'plan', 'plans'], key: 'pricing', publicOnly: true },
  { keywords: ['standard plan', 'upgrade to standard'], key: 'upgradeStandard', authoritativeOnly: true },
  { keywords: ['premium plan', 'upgrade to premium', 'pdf export', 'build with profile'], key: 'upgradePremium', authoritativeOnly: true },
];

// Returns up to `max` relevant links for a message, deterministically —
// pure keyword matching, no AI call involved. Order preserved from
// LINK_RULES (roughly most-to-least specific).
export function resolveLinks(message: string, authoritative: boolean, max = 2): QuickLink[] {
  const lower = message.toLowerCase();
  const matched: QuickLink[] = [];
  for (const rule of LINK_RULES) {
    if (rule.publicOnly && authoritative) continue;
    if (rule.authoritativeOnly && !authoritative) continue;
    if (rule.keywords.some((kw) => lower.includes(kw))) {
      const link = QUICK_LINKS[rule.key];
      if (link && !matched.some((m) => m.key === link.key)) matched.push(link);
    }
    if (matched.length >= max) break;
  }
  return matched;
}
