import mammoth from 'mammoth';
import {
  TemplateSlot,
  TemplateSectionKey,
  TemplateFontFamily,
  SECTION_LABELS,
  REQUIRED_SECTIONS_FOR_UPLOAD,
  TEMPLATE_UPLOAD_REQUIREMENTS,
  DEFAULT_TEMPLATE_CONFIGS,
  ALL_SECTION_KEYS,
  isValidFontFamily,
  isValidSectionOrder,
} from '@/lib/templateStyle';
import { analyzeTemplateUpload as callSparkTemplateAnalysis } from '@/lib/ai/config';

// Server-only pipeline for turning an admin-uploaded .docx sample into the
// same structured settings (fontFamily, sectionOrder) the rest of the
// template system already uses. Never touches raw markup — the file is
// only ever read for its plain text, and everything downstream of that is
// a small, validated set of enum-like values, same as manual admin edits.

export class TemplateUploadError extends Error {}

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5MB — a resume sample has no reason to be bigger
const MIN_TEXT_LENGTH = 200; // below this, it's not a real resume sample

export async function extractTextFromDocx(buffer: Buffer): Promise<string> {
  const result = await mammoth.extractRawText({ buffer });
  return result.value || '';
}

export function validateUploadFile(file: { name: string; size: number; type: string }) {
  if (file.size > MAX_FILE_BYTES) {
    throw new TemplateUploadError('File is too large — please keep it under 5MB.');
  }
  const isDocx =
    file.name.toLowerCase().endsWith('.docx') ||
    file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  if (!isDocx) {
    throw new TemplateUploadError('Only .docx files are supported right now — export your sample from Word (or Google Docs) as .docx and try again.');
  }
}

const SECTION_KEYWORDS: Record<TemplateSectionKey, string[]> = {
  summary: ['summary', 'objective', 'profile'],
  experience: ['experience', 'work history', 'employment'],
  education: ['education', 'academic'],
  skills: ['skills', 'competencies', 'expertise'],
};

// Cheap, deterministic, zero-token gate. Catches the obvious rejects (way
// too short, missing a whole required section) before spending anything
// on an AI call — matches the project-wide rule to keep AI usage minimal.
export function precheckDocument(text: string, slot: TemplateSlot): { ok: true } | { ok: false; reason: string } {
  const trimmed = text.trim();
  if (trimmed.length < MIN_TEXT_LENGTH) {
    return { ok: false, reason: 'This document looks too short to be a full resume sample.' };
  }

  const lower = trimmed.toLowerCase();
  const missing = REQUIRED_SECTIONS_FOR_UPLOAD[slot].filter(
    (key) => !SECTION_KEYWORDS[key].some((kw) => lower.includes(kw))
  );

  if (missing.length > 0) {
    return {
      ok: false,
      reason: `Missing expected section(s) for a ${slot} template: ${missing.map((k) => SECTION_LABELS[k]).join(', ')}.`,
    };
  }

  return { ok: true };
}

export interface TemplateAnalysisResult {
  fontFamily: TemplateFontFamily;
  sectionOrder: TemplateSectionKey[];
}

// The AI is only asked to order the sections that actually appear in the
// document (see TEMPLATE_ANALYSIS_SYSTEM_PROMPT) — a section it's never
// required to have (e.g. no Summary in an Executive sample) may genuinely
// be missing, and the model has no reliable way to invent a position for
// content that isn't there. The stored config still needs all 4 keys
// (isValidSectionOrder requires a full permutation, since the renderer
// always lays out all 4), so any section the AI didn't mention is appended
// here, after the ones it did, in this template's normal default order.
// Returns null only for genuinely malformed output (unknown values,
// duplicates) — not for a merely-incomplete-but-valid list.
function repairSectionOrder(raw: unknown, slot: TemplateSlot): TemplateSectionKey[] | null {
  if (!Array.isArray(raw)) return null;
  const seen: TemplateSectionKey[] = [];
  for (const entry of raw) {
    if (typeof entry !== 'string' || !(ALL_SECTION_KEYS as string[]).includes(entry)) return null;
    const key = entry as TemplateSectionKey;
    if (seen.includes(key)) return null; // duplicate — genuinely malformed, don't guess
    seen.push(key);
  }
  const defaultOrder = DEFAULT_TEMPLATE_CONFIGS[slot].sectionOrder;
  const missing = defaultOrder.filter((key) => !seen.includes(key));
  return [...seen, ...missing];
}

// The one AI call in this whole flow — only reached after precheckDocument
// already passed. Truncates input and caps output tokens; see
// analyzeTemplateUpload in src/lib/ai/config.ts (the chokepoint) for the
// actual request.
export async function analyzeWithSpark(text: string, slot: TemplateSlot): Promise<TemplateAnalysisResult> {
  const requirements = TEMPLATE_UPLOAD_REQUIREMENTS[slot];
  const result = await callSparkTemplateAnalysis(slot, requirements, text);

  if (!result.ok) {
    throw new TemplateUploadError(result.reason || `This document doesn't look like a fit for the ${slot} template.`);
  }
  if (!result.fontFamily || !isValidFontFamily(result.fontFamily)) {
    throw new TemplateUploadError("Couldn't confidently analyze this document's style — please try again.");
  }
  const sectionOrder = repairSectionOrder(result.sectionOrder, slot);
  if (!sectionOrder || !isValidSectionOrder(sectionOrder)) {
    throw new TemplateUploadError("Couldn't confidently analyze this document's structure — please try again.");
  }

  return { fontFamily: result.fontFamily, sectionOrder };
}
