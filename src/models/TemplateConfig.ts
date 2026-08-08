import { Schema, models, model } from 'mongoose';
import { TemplateSlot, TemplateFontFamily, TemplateSectionKey, SidebarPosition } from '@/lib/templateStyle';

export type TemplateConfigSource = 'system' | 'admin';

export interface ITemplateConfig {
  _id: string;
  slot: TemplateSlot;
  fontFamily: TemplateFontFamily;
  accentColor: string;
  sectionOrder: TemplateSectionKey[];
  sidebarPosition: SidebarPosition;
  // Which of the (at most 2) saved variants for this slot is currently
  // live — the built-in system default, or the admin's uploaded-and-
  // validated template (see TemplateUpload). Purely informational for the
  // admin UI; this document's own fields are always what's actually
  // served, regardless of source.
  activeSource: TemplateConfigSource;
  updatedAt: Date;
}

// One document per slot (minimal/executive/modern) — upserted from the
// admin Templates page. Never holds raw HTML/CSS/code, only whitelisted
// values validated in the API route before this ever gets written.
const TemplateConfigSchema = new Schema<ITemplateConfig>({
  slot: { type: String, enum: ['minimal', 'executive', 'modern'], required: true, unique: true },
  fontFamily: { type: String, enum: ['inter', 'georgia', 'times', 'garamond', 'helvetica'], default: 'inter' },
  accentColor: { type: String, default: '#00C2A8' },
  sectionOrder: {
    type: [String],
    default: ['summary', 'experience', 'education', 'skills'],
  },
  sidebarPosition: { type: String, enum: ['left', 'right'], default: 'left' },
  activeSource: { type: String, enum: ['system', 'admin'], default: 'system' },
}, { timestamps: true });

export default models.TemplateConfig || model<ITemplateConfig>('TemplateConfig', TemplateConfigSchema);
