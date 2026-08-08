// Shared types for the admin-configurable template styling system. Deliberately
// a *structured* config — a curated font list, a validated hex color, a
// whitelisted section order, a two-way sidebar toggle — rather than raw
// HTML/CSS upload. An admin account can only ever pick from known-safe
// values here; nothing here is ever interpreted as code.

export type TemplateSlot = 'minimal' | 'executive' | 'modern';

export type TemplateFontFamily = 'inter' | 'georgia' | 'times' | 'garamond' | 'helvetica';

export type TemplateSectionKey = 'summary' | 'experience' | 'education' | 'skills';

export type SidebarPosition = 'left' | 'right';

export interface TemplateStyleConfig {
  slot: TemplateSlot;
  fontFamily: TemplateFontFamily;
  accentColor: string; // "#rrggbb"
  // Minimal/Executive render all 4 sections top-to-bottom in this order.
  // Modern's layout is structurally a sidebar (Skills, Education) + main
  // column (Summary, Experience) split, not a single stack — for Modern
  // this array only controls the relative order of 'summary' vs
  // 'experience' inside the main column; Skills/Education stay pinned to
  // the sidebar, in that order, regardless of what's stored here.
  sectionOrder: TemplateSectionKey[];
  // Only meaningful for the 'modern' slot — which side the dark sidebar
  // sits on. Minimal/Executive are single-column and ignore this.
  sidebarPosition: SidebarPosition;
}

export const FONT_FAMILY_OPTIONS: { value: TemplateFontFamily; label: string }[] = [
  { value: 'inter', label: 'Inter (sans, app default)' },
  { value: 'helvetica', label: 'Helvetica (sans, classic)' },
  { value: 'georgia', label: 'Georgia (serif)' },
  { value: 'times', label: 'Times New Roman (serif)' },
  { value: 'garamond', label: 'Garamond (serif)' },
];

// System font stacks only — no webfont loading needed, which keeps the
// Word/PDF export and print pipeline predictable and ATS-safe.
export const FONT_FAMILY_CSS: Record<TemplateFontFamily, string> = {
  inter: 'var(--font-body)',
  helvetica: 'Helvetica, Arial, sans-serif',
  georgia: 'Georgia, "Times New Roman", serif',
  times: '"Times New Roman", Times, serif',
  garamond: '"EB Garamond", Garamond, serif',
};

export const SECTION_LABELS: Record<TemplateSectionKey, string> = {
  summary: 'Summary',
  experience: 'Experience',
  education: 'Education',
  skills: 'Skills',
};

export const ALL_SECTION_KEYS: TemplateSectionKey[] = ['summary', 'experience', 'education', 'skills'];
export const ALL_TEMPLATE_SLOTS: TemplateSlot[] = ['minimal', 'executive', 'modern'];

// Shown to the admin before they upload a custom template sample, and used
// server-side (see src/lib/templateUploadAnalysis.ts) to check the upload
// against — each slot's real component has a genuinely different layout,
// so "fits the template" means something different per slot.
export const TEMPLATE_UPLOAD_REQUIREMENTS: Record<TemplateSlot, string> = {
  minimal: 'Single-column layout. Must clearly include an Experience section and an Education section. Keep it clean and understated — this slot is not built for a sidebar.',
  executive: 'Single-column, centered-header layout. Must clearly include an Experience section and an Education section. Reads best in a formal, senior-level tone.',
  modern: 'Two-column layout with a sidebar. Must clearly include Experience, Education, and Skills sections — Skills and Education anchor the sidebar column specifically.',
};

// Required section keys per slot, used by the deterministic keyword
// pre-check before any AI call is made (see templateUploadAnalysis.ts) —
// catches obviously-incomplete uploads for free, so Spark only ever
// analyzes documents that already passed a basic sanity check.
export const REQUIRED_SECTIONS_FOR_UPLOAD: Record<TemplateSlot, TemplateSectionKey[]> = {
  minimal: ['experience', 'education'],
  executive: ['experience', 'education'],
  modern: ['experience', 'education', 'skills'],
};

// Matches the look every template already had before this system existed —
// saving nothing changes nothing. Admin edits are additive from here.
export const DEFAULT_TEMPLATE_CONFIGS: Record<TemplateSlot, TemplateStyleConfig> = {
  minimal: {
    slot: 'minimal',
    fontFamily: 'inter',
    accentColor: '#00C2A8',
    sectionOrder: ['summary', 'experience', 'education', 'skills'],
    sidebarPosition: 'left',
  },
  executive: {
    slot: 'executive',
    fontFamily: 'georgia',
    accentColor: '#00C2A8',
    sectionOrder: ['summary', 'experience', 'education', 'skills'],
    sidebarPosition: 'left',
  },
  modern: {
    slot: 'modern',
    fontFamily: 'inter',
    accentColor: '#00C2A8',
    sectionOrder: ['summary', 'experience', 'education', 'skills'],
    sidebarPosition: 'left',
  },
};

const HEX_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;

export function isValidHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_COLOR_PATTERN.test(value);
}

export function isValidTemplateSlot(value: unknown): value is TemplateSlot {
  return value === 'minimal' || value === 'executive' || value === 'modern';
}

export function isValidFontFamily(value: unknown): value is TemplateFontFamily {
  return typeof value === 'string' && value in FONT_FAMILY_CSS;
}

export function isValidSidebarPosition(value: unknown): value is SidebarPosition {
  return value === 'left' || value === 'right';
}

// A section order is valid if it's some permutation of exactly the 4 known
// keys — no duplicates, no unknown values slipping in.
export function isValidSectionOrder(value: unknown): value is TemplateSectionKey[] {
  if (!Array.isArray(value) || value.length !== ALL_SECTION_KEYS.length) return false;
  const seen = new Set(value);
  if (seen.size !== ALL_SECTION_KEYS.length) return false;
  return ALL_SECTION_KEYS.every((key) => seen.has(key));
}

// Sample data for admin-side live previews — never persisted, never shown
// to real users.
export const SAMPLE_RESUME_FOR_PREVIEW = {
  _id: 'preview',
  title: 'Preview',
  templateId: 'minimal',
  personalInfo: {
    fullName: 'Alex Rivera',
    email: 'alex.rivera@email.com',
    phone: '(555) 012-3456',
    location: 'Austin, TX',
    summary: 'Product designer with 5+ years building ATS-friendly, conversion-focused interfaces for SaaS teams.',
  },
  experience: [
    {
      company: 'Northwind Studio',
      position: 'Senior Product Designer',
      startDate: '2022-01',
      endDate: '',
      current: true,
      bullets: ['Led redesign that increased signup conversion by 18%', 'Mentored 3 junior designers'],
    },
  ],
  education: [
    { school: 'State University', degree: 'B.A.', field: 'Design', startDate: '2014-09', endDate: '2018-05' },
  ],
  skills: ['Figma', 'Design Systems', 'User Research', 'Prototyping'],
};
