import mongoose, { Schema, models, model } from 'mongoose';

// 'standard' sits between the two: unlocks Executive/Modern templates and
// Spark AI on the resume editor's own fields, but not Build with Profile
// or PDF export — those stay Premium-only.
export type UserTier = 'free' | 'standard' | 'premium';
export type UserRole = 'user' | 'admin';
export type AccessLevel = 'full' | 'medium' | 'limited';

export interface UserPermissions {
  templateExecutive: boolean;
  templateModern: boolean;
  buildWithProfile: boolean;
  pdfExport: boolean;
  aiAccess: boolean;
  atsFullInsights: boolean;
}

// "Spark" AI credits ledger (see src/lib/ai) — Phase 0 groundwork only, no
// model is hosted yet. remaining is what gates a generative rewrite call;
// used is kept around purely as a running history/display total.
export interface IAiCredits {
  remaining: number;
  used: number;
}

export interface IUser {
  _id: string;
  name: string;
  email: string;
  passwordHash: string;
  tier: UserTier;
  role: UserRole;
  accessLevel: AccessLevel;
  permissions: UserPermissions;
  suspended: boolean;
  aiCredits: IAiCredits;
  createdAt: Date;
}

const PermissionsSchema = new Schema<UserPermissions>({
  templateExecutive: { type: Boolean, default: false },
  templateModern: { type: Boolean, default: false },
  buildWithProfile: { type: Boolean, default: false },
  pdfExport: { type: Boolean, default: false },
  aiAccess: { type: Boolean, default: false },
  atsFullInsights: { type: Boolean, default: false },
}, { _id: false });

const AiCreditsSchema = new Schema<IAiCredits>({
  remaining: { type: Number, default: 0 },
  used: { type: Number, default: 0 },
}, { _id: false });

const UserSchema = new Schema<IUser>({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  // New registrations start as genuinely free — no more auto-premium.
  // Grant testing/unlimited access per-account via Admin → Access Level
  // (accessLevel: 'full'), not by defaulting everyone to premium here.
  tier: { type: String, enum: ['free', 'standard', 'premium'], default: 'free' },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  // full = everything unlocked. medium = per-user toggles in `permissions`.
  // limited = real tier-based gating applies. New users default to
  // 'limited' so registration reflects real free-tier restrictions;
  // admins grant 'full' manually per-account when needed.
  accessLevel: { type: String, enum: ['full', 'medium', 'limited'], default: 'limited' },
  permissions: { type: PermissionsSchema, default: () => ({}) },
  suspended: { type: Boolean, default: false },
  // Free tier starts at 0 credits by design — see src/lib/ai/credits.ts for
  // where premium/full-access grants actually top this up.
  aiCredits: { type: AiCreditsSchema, default: () => ({}) },
  createdAt: { type: Date, default: Date.now },
});

export default models.User || model<IUser>('User', UserSchema);