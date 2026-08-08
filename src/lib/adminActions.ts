import dbConnect from '@/lib/mongodb';
import User, { UserPermissions } from '@/models/User';
import Resume from '@/models/Resume';
import UserProfile from '@/models/UserProfile';
import TemplateConfig from '@/models/TemplateConfig';
import {
  TemplateSlot,
  DEFAULT_TEMPLATE_CONFIGS,
  isValidHexColor,
  isValidFontFamily,
  isValidSidebarPosition,
} from '@/lib/templateStyle';
import { getAllTemplateConfigs } from '@/lib/templateConfigService';
import { FULL_ACCESS_CREDIT_GRANT } from '@/lib/ai/credits';

// Shared business logic behind both the REST admin routes AND the Spark
// admin assistant's tools — one place enforcing the same rules (admin
// accounts are immune to suspend/delete/access changes, full access is a
// one-way door) regardless of which path triggered the action. The REST
// routes under /api/admin still have their own inline copies of these
// checks too; unifying that fully is a reasonable follow-up, flagged here
// rather than done silently.

export class AdminActionError extends Error {}

async function findTargetUser(email: string) {
  await dbConnect();
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) throw new AdminActionError(`No user found with email ${email}.`);
  if (user.role === 'admin') throw new AdminActionError('Admin accounts cannot be modified or deleted through this tool.');
  return user;
}

// ---- Read-only ----

export async function getStats() {
  await dbConnect();
  const users = await User.find({}, 'tier suspended');
  return {
    totalUsers: users.length,
    premiumCount: users.filter((u) => u.tier === 'premium').length,
    freeCount: users.filter((u) => u.tier !== 'premium').length,
    suspendedCount: users.filter((u) => u.suspended).length,
  };
}

export async function listUsers(filter: { tier?: string; suspended?: boolean; accessLevel?: string }) {
  await dbConnect();
  const query: Record<string, unknown> = {};
  if (filter.tier) query.tier = filter.tier;
  if (typeof filter.suspended === 'boolean') query.suspended = filter.suspended;
  if (filter.accessLevel) query.accessLevel = filter.accessLevel;

  const users = await User.find(query, 'name email tier role accessLevel suspended createdAt')
    .limit(50)
    .sort({ createdAt: -1 });

  return users.map((u) => ({
    name: u.name,
    email: u.email,
    tier: u.tier,
    role: u.role,
    accessLevel: u.accessLevel,
    suspended: u.suspended,
  }));
}

export async function getUserByEmail(email: string) {
  await dbConnect();
  const user = await User.findOne(
    { email: email.toLowerCase() },
    'name email tier role accessLevel permissions suspended createdAt'
  );
  if (!user) return null;
  return {
    name: user.name,
    email: user.email,
    tier: user.tier,
    role: user.role,
    accessLevel: user.accessLevel,
    permissions: user.permissions,
    suspended: user.suspended,
  };
}

export async function listTemplateConfigs() {
  const configs = await getAllTemplateConfigs();
  const slots: TemplateSlot[] = ['minimal', 'executive', 'modern'];
  return slots.map((slot) => configs[slot]);
}

// ---- Write actions: each has a preview() (read-only, used to build the
// confirmation card) and an apply() (the actual mutation, only ever called
// after the admin clicks confirm). ----

export async function previewSetUserSuspended(email: string, suspended: boolean) {
  const user = await findTargetUser(email);
  if (user.suspended === suspended) {
    return `${user.name} (${user.email}) is already ${suspended ? 'suspended' : 'active'}. No change needed.`;
  }
  return `${suspended ? 'Suspend' : 'Unsuspend'} ${user.name} (${user.email})?`;
}
export async function applySetUserSuspended(email: string, suspended: boolean) {
  const user = await findTargetUser(email);
  user.suspended = suspended;
  await user.save();
  return `${user.name} (${user.email}) is now ${suspended ? 'suspended' : 'active'}.`;
}

export async function previewDeleteUser(email: string) {
  const user = await findTargetUser(email);
  return `Permanently delete ${user.name} (${user.email})? This also deletes their resumes and profile. This cannot be undone.`;
}
export async function applyDeleteUser(email: string) {
  const user = await findTargetUser(email);
  await Resume.deleteMany({ userId: user._id });
  await UserProfile.deleteOne({ userId: user._id });
  await User.findByIdAndDelete(user._id);
  return `${user.name} (${user.email}) has been deleted, along with their resumes and profile.`;
}

export async function previewSetAccessLevel(email: string, accessLevel: 'full' | 'medium' | 'limited') {
  const user = await findTargetUser(email);
  if (!['full', 'medium', 'limited'].includes(accessLevel)) {
    throw new AdminActionError('accessLevel must be full, medium, or limited.');
  }
  if (user.accessLevel === 'full' && accessLevel !== 'full') {
    throw new AdminActionError(`${user.email} already has full access, which can't be revoked once granted.`);
  }
  const extra = accessLevel === 'full' ? ' This also upgrades them to Premium and cannot be undone.' : '';
  return `Set ${user.name} (${user.email}) to ${accessLevel} access?${extra}`;
}
export async function applySetAccessLevel(email: string, accessLevel: 'full' | 'medium' | 'limited') {
  const user = await findTargetUser(email);
  if (user.accessLevel === 'full' && accessLevel !== 'full') {
    throw new AdminActionError('Full access cannot be revoked once granted.');
  }
  user.accessLevel = accessLevel;
  if (accessLevel === 'full') {
    user.tier = 'premium';
    user.aiCredits.remaining = FULL_ACCESS_CREDIT_GRANT;
  }
  await user.save();
  return `${user.name} (${user.email}) is now set to ${accessLevel} access.`;
}

const PERMISSION_KEYS: (keyof UserPermissions)[] = ['templateExecutive', 'templateModern', 'buildWithProfile', 'pdfExport', 'aiAccess', 'atsFullInsights'];

export async function previewSetUserPermission(email: string, key: string, value: boolean) {
  const user = await findTargetUser(email);
  if (!PERMISSION_KEYS.includes(key as keyof UserPermissions)) {
    throw new AdminActionError(`"${key}" isn't a real permission. Valid options: ${PERMISSION_KEYS.join(', ')}.`);
  }
  return `Set "${key}" to ${value} for ${user.name} (${user.email})? Only takes effect while their access level is "medium".`;
}
export async function applySetUserPermission(email: string, key: string, value: boolean) {
  const user = await findTargetUser(email);
  if (!PERMISSION_KEYS.includes(key as keyof UserPermissions)) {
    throw new AdminActionError(`"${key}" isn't a real permission.`);
  }
  user.permissions = { ...user.permissions, [key]: value };
  await user.save();
  return `"${key}" is now ${value} for ${user.name} (${user.email}).`;
}

interface TemplateStylePatch {
  fontFamily?: string;
  accentColor?: string;
  sidebarPosition?: string;
}

export async function previewUpdateTemplateStyle(slot: TemplateSlot, patch: TemplateStylePatch) {
  const fields = Object.keys(patch).filter((k) => patch[k as keyof TemplateStylePatch] !== undefined);
  if (fields.length === 0) throw new AdminActionError('No fields to update were given.');
  return `Update the ${slot} template's ${fields.join(', ')}?`;
}
export async function applyUpdateTemplateStyle(slot: TemplateSlot, patch: TemplateStylePatch) {
  if (patch.fontFamily && !isValidFontFamily(patch.fontFamily)) {
    throw new AdminActionError('Invalid font family.');
  }
  if (patch.accentColor && !isValidHexColor(patch.accentColor)) {
    throw new AdminActionError('accentColor must be a hex color like #00C2A8.');
  }
  if (patch.sidebarPosition && !isValidSidebarPosition(patch.sidebarPosition)) {
    throw new AdminActionError('sidebarPosition must be "left" or "right".');
  }

  await dbConnect();
  const existing = await TemplateConfig.findOne({ slot });
  const base = existing || DEFAULT_TEMPLATE_CONFIGS[slot];

  await TemplateConfig.findOneAndUpdate(
    { slot },
    {
      slot,
      fontFamily: patch.fontFamily ?? base.fontFamily,
      accentColor: patch.accentColor ?? base.accentColor,
      sectionOrder: base.sectionOrder,
      sidebarPosition: patch.sidebarPosition ?? base.sidebarPosition,
    },
    { new: true, upsert: true }
  );

  return `Updated the ${slot} template.`;
}
