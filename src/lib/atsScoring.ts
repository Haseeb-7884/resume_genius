// Deterministic (zero-token) ATS scoring for the public ATS Score tool
// (src/app/ats-score/page.tsx, /api/ats-score/analyze). Reuses the
// existing rule-based resume checker (src/lib/ai/ruleEngine.ts — weak
// verbs, passive voice, filler words, missing metrics) rather than
// duplicating that logic, and adds the structural checks a whole-document
// score needs on top: contact info, section presence, quantified
// achievements, action-verb density, and overlap with the candidate's
// chosen field's keyword list.
//
// This does all of the actual scoring — the one Spark AI call
// (src/lib/ai/config.ts#analyzeResumeForAts) only ever adds a small number
// of *complementary* higher-level insights on top of what's computed here,
// which is why the AI call can stay small and cheap: the bulk of the
// analysis costs nothing.

import { analyzeText, RuleSuggestion } from '@/lib/ai/ruleEngine';

export interface AtsFieldOption {
  value: string;
  label: string;
  keywords: string[];
}

export const ATS_FIELD_OPTIONS: AtsFieldOption[] = [
  {
    value: 'software-engineering', label: 'Software Engineering',
    keywords: ['javascript', 'python', 'react', 'api', 'database', 'git', 'cloud', 'testing', 'agile', 'sql', 'ci/cd', 'microservices'],
  },
  {
    value: 'data-analytics', label: 'Data & Analytics',
    keywords: ['sql', 'python', 'excel', 'dashboard', 'reporting', 'statistics', 'visualization', 'machine learning', 'etl', 'tableau', 'power bi', 'forecasting'],
  },
  {
    value: 'design', label: 'Design (Product / UX / Graphic)',
    keywords: ['figma', 'prototyping', 'user research', 'wireframe', 'design system', 'usability', 'adobe', 'accessibility', 'branding', 'typography'],
  },
  {
    value: 'marketing', label: 'Marketing',
    keywords: ['campaign', 'seo', 'content', 'social media', 'analytics', 'brand', 'conversion', 'email marketing', 'audience', 'roi'],
  },
  {
    value: 'sales', label: 'Sales & Business Development',
    keywords: ['quota', 'pipeline', 'crm', 'closing', 'negotiation', 'prospecting', 'revenue', 'client relationship', 'b2b', 'account management'],
  },
  {
    value: 'finance', label: 'Finance & Accounting',
    keywords: ['budget', 'forecasting', 'reconciliation', 'gaap', 'audit', 'financial modeling', 'excel', 'accounts payable', 'variance analysis', 'compliance'],
  },
  {
    value: 'customer-support', label: 'Customer Support',
    keywords: ['ticketing', 'sla', 'customer satisfaction', 'troubleshooting', 'crm', 'escalation', 'zendesk', 'response time', 'retention'],
  },
  {
    value: 'hr', label: 'Human Resources',
    keywords: ['recruiting', 'onboarding', 'employee relations', 'payroll', 'benefits', 'performance review', 'compliance', 'hris', 'talent acquisition'],
  },
  {
    value: 'operations', label: 'Operations & Supply Chain',
    keywords: ['logistics', 'inventory', 'process improvement', 'vendor management', 'procurement', 'lean', 'forecasting', 'warehouse', 'distribution'],
  },
  { value: 'other', label: 'Other / General', keywords: [] },
];

export function getFieldOption(value: string): AtsFieldOption {
  return ATS_FIELD_OPTIONS.find((f) => f.value === value) || ATS_FIELD_OPTIONS[ATS_FIELD_OPTIONS.length - 1];
}

const SECTION_KEYWORDS: Record<'summary' | 'experience' | 'education' | 'skills', string[]> = {
  summary: ['summary', 'objective', 'profile'],
  experience: ['experience', 'work history', 'employment'],
  education: ['education', 'academic'],
  skills: ['skills', 'competencies', 'expertise'],
};

const STRONG_ACTION_VERBS = [
  'led', 'built', 'launched', 'created', 'managed', 'designed', 'implemented', 'increased', 'decreased',
  'reduced', 'improved', 'optimized', 'delivered', 'achieved', 'drove', 'spearheaded', 'established',
  'negotiated', 'streamlined', 'automated', 'mentored', 'coordinated', 'analyzed', 'developed', 'launched',
];

export interface AtsScoreBreakdown {
  contactInfo: number;
  sections: number;
  quantifiedAchievements: number;
  actionVerbs: number;
  fieldKeywordMatch: number;
  length: number;
}

export interface AtsScoreResult {
  score: number;
  breakdown: AtsScoreBreakdown;
  matchedKeywords: string[];
  missingKeywords: string[];
  ruleIssues: RuleSuggestion[];
  deterministicInsights: string[];
  wordCount: number;
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export const MIN_WORD_COUNT = 60; // below this, there's not enough real content to score meaningfully

export function computeAtsScore(text: string, fieldValue: string): AtsScoreResult {
  const field = getFieldOption(fieldValue);
  const lower = text.toLowerCase();
  const wordCount = text.trim().split(/\s+/).filter(Boolean).length;

  const hasEmail = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(text);
  const hasPhone = /(\+?\d[\d\s().-]{7,}\d)/.test(text);
  const contactInfo = (hasEmail ? 8 : 0) + (hasPhone ? 7 : 0);

  const sectionEntries = Object.entries(SECTION_KEYWORDS) as [keyof typeof SECTION_KEYWORDS, string[]][];
  const presentSections = sectionEntries.filter(([, kws]) => kws.some((kw) => lower.includes(kw))).map(([key]) => key);
  const missingSections = sectionEntries.map(([key]) => key).filter((key) => !presentSections.includes(key));
  const sections = Math.round((presentSections.length / sectionEntries.length) * 25);

  const numberMatches = text.match(/\d+(\.\d+)?%|\$\d+|\b\d{2,}\b/g) || [];
  const quantifiedAchievements = Math.min(15, numberMatches.length * 3);

  const verbHits = STRONG_ACTION_VERBS.filter((v) => new RegExp(`\\b${v}\\b`, 'i').test(text));
  const actionVerbs = Math.min(15, verbHits.length * 2);

  let fieldKeywordMatch = 10; // neutral score when "Other / General" is selected — no keyword list to compare against
  let matchedKeywords: string[] = [];
  let missingKeywords: string[] = [];
  if (field.keywords.length > 0) {
    matchedKeywords = field.keywords.filter((kw) => lower.includes(kw.toLowerCase()));
    missingKeywords = field.keywords.filter((kw) => !matchedKeywords.includes(kw));
    fieldKeywordMatch = Math.round((matchedKeywords.length / field.keywords.length) * 20);
  }

  let length = 10;
  if (wordCount < 150) length = 2;
  else if (wordCount < 250) length = 6;
  else if (wordCount > 1200) length = 5;

  const breakdown: AtsScoreBreakdown = { contactInfo, sections, quantifiedAchievements, actionVerbs, fieldKeywordMatch, length };
  const score = Math.max(0, Math.min(100, contactInfo + sections + quantifiedAchievements + actionVerbs + fieldKeywordMatch + length));

  const ruleIssues = analyzeText(text);

  const deterministicInsights: string[] = [];
  if (!hasEmail) deterministicInsights.push('No email address found — make sure your contact info is easy to spot at the top of the resume.');
  if (!hasPhone) deterministicInsights.push('No phone number detected — add one so recruiters can reach you directly.');
  if (missingSections.length > 0) {
    deterministicInsights.push(`Missing section(s): ${missingSections.map(capitalize).join(', ')} — both ATS software and recruiters expect to find these.`);
  }
  if (quantifiedAchievements === 0) {
    deterministicInsights.push('No quantified results found (numbers, %, $) — adding measurable outcomes makes your impact concrete.');
  }
  if (verbHits.length < 3) {
    deterministicInsights.push('Few strong action verbs detected — lead more bullets with words like "led", "built", or "reduced" instead of passive phrasing.');
  }
  if (field.keywords.length > 0 && fieldKeywordMatch < 10) {
    deterministicInsights.push(`Low keyword overlap with ${field.label} — consider mentioning: ${missingKeywords.slice(0, 4).join(', ')}.`);
  }
  if (wordCount < 150) {
    deterministicInsights.push('This resume looks quite short — ATS systems and recruiters usually expect more detail on experience and skills.');
  }
  const seenRuleTypes = new Set<string>();
  for (const issue of ruleIssues) {
    if (seenRuleTypes.has(issue.type)) continue;
    seenRuleTypes.add(issue.type);
    deterministicInsights.push(issue.message);
  }

  return { score, breakdown, matchedKeywords, missingKeywords, ruleIssues, deterministicInsights, wordCount };
}
