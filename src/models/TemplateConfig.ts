import { Schema, models, model } from 'mongoose';
import { TemplateSlot, TemplateFontFamily, TemplateSectionKey, SidebarPosition } from '@/lib/templateStyle';

export interface ITemplateConfig {
  _id: string;
  slot: TemplateSlot;
  fontFamily: TemplateFontFamily;
  accentColor: string;
  sectionOrder: TemplateSectionKey[];
  sidebarPosition: SidebarPosition;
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
}, { timestamps: true });

export default models.TemplateConfig || model<ITemplateConfig>('TemplateConfig', TemplateConfigSchema);
