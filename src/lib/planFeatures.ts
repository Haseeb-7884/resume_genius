import { getEffectiveAccess } from '@/lib/access';

// Single source of truth for "what does each plan include" — used by the
// marketing pricing section (src/app/page.tsx) AND the account page's plan
// picker (src/app/(portal)/account/page.tsx), which is what this file
// exists to fix: those two previously kept their own hand-written feature
// lists that had already drifted out of sync with each other, and neither
// mentioned the ATS score checker at all. Import PLAN_FEATURES anywhere a
// plan needs to be described and the tick/cross marks are guaranteed to
// match reality, because the gated rows are derived from
// getEffectiveAccess() — the same function that actually enforces access —
// instead of being separately hand-maintained booleans that could drift
// from what the app really does.

const free = getEffectiveAccess({ tier: 'free', accessLevel: 'limited' });
const standard = getEffectiveAccess({ tier: 'standard', accessLevel: 'limited' });
const premium = getEffectiveAccess({ tier: 'premium', accessLevel: 'limited' });

export interface PlanFeatureRow {
  label: string;
  free: boolean;
  standard: boolean;
  premium: boolean;
}

export const PLAN_FEATURES: PlanFeatureRow[] = [
  { label: 'Unlimited resumes, built from scratch', free: true, standard: true, premium: true },
  { label: 'Minimal template', free: true, standard: true, premium: true },
  { label: 'Word (.docx) export', free: true, standard: true, premium: true },
  { label: 'ATS Score Checker', free: true, standard: true, premium: true },
  { label: 'Executive & Modern templates', free: free.templateExecutive, standard: standard.templateExecutive, premium: premium.templateExecutive },
  { label: 'Spark AI — rewrite your summary & bullet points', free: free.aiAccess, standard: standard.aiAccess, premium: premium.aiAccess },
  { label: 'Full ATS insights + Spark auto-correct', free: free.atsFullInsights, standard: standard.atsFullInsights, premium: premium.atsFullInsights },
  { label: 'Build with Profile — fill your info once, reuse it everywhere', free: free.buildWithProfile, standard: standard.buildWithProfile, premium: premium.buildWithProfile },
  { label: 'PDF export', free: free.pdfExport, standard: standard.pdfExport, premium: premium.pdfExport },
];
