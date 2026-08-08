import { Schema, models, model } from 'mongoose';
import { TemplateSlot, TemplateFontFamily, TemplateSectionKey } from '@/lib/templateStyle';

export interface ITemplateUpload {
  _id: string;
  slot: TemplateSlot;
  fileName: string;
  // Extracted from the uploaded sample by Spark — never the raw file
  // content itself, and never markup/code. Same shape as the fields on
  // TemplateConfig, just sourced from analysis instead of manual admin
  // input. accentColor/sidebarPosition aren't extracted (not reliably
  // inferable from plain document text) — those stay whatever the admin
  // has set on TemplateConfig already, adjustable by hand as before.
  fontFamily: TemplateFontFamily;
  sectionOrder: TemplateSectionKey[];
  createdAt: Date;
}

// One admin-uploaded template per slot, max — enforced both here (unique
// index) and in the upload route (which checks first and returns a clear
// error rather than relying on a raw duplicate-key error reaching the
// admin). To replace an existing upload, the admin deletes it first; there
// is deliberately no silent overwrite.
const TemplateUploadSchema = new Schema<ITemplateUpload>({
  slot: { type: String, enum: ['minimal', 'executive', 'modern'], required: true, unique: true },
  fileName: { type: String, required: true },
  fontFamily: { type: String, enum: ['inter', 'georgia', 'times', 'garamond', 'helvetica'], required: true },
  sectionOrder: { type: [String], required: true },
}, { timestamps: { createdAt: true, updatedAt: false } });

export default models.TemplateUpload || model<ITemplateUpload>('TemplateUpload', TemplateUploadSchema);
