import { Schema, models, model } from 'mongoose';

export type HeroVariant = 'old' | 'new';

// Singleton document (one row, key: 'homepage') controlling which
// navbar/hero pair renders on the public homepage. Both variants stay
// fully implemented in the codebase — this just flips which one a
// server component reads before rendering, from the admin Homepage page.
export interface ISiteSettings {
  _id: string;
  key: string;
  heroVariant: HeroVariant;
  updatedAt: Date;
}

const SiteSettingsSchema = new Schema<ISiteSettings>({
  key: { type: String, required: true, unique: true },
  heroVariant: { type: String, enum: ['old', 'new'], default: 'new' },
}, { timestamps: true });

export default models.SiteSettings || model<ISiteSettings>('SiteSettings', SiteSettingsSchema);
