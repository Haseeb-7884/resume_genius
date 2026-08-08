export type AccessLevel = 'full' | 'medium' | 'limited';
export type UserTier = 'free' | 'standard' | 'premium';

export interface UserPermissions {
  templateExecutive: boolean;
  templateModern: boolean;
  buildWithProfile: boolean;
  pdfExport: boolean;
  aiAccess: boolean;
  atsFullInsights: boolean;
}

export const DEFAULT_PERMISSIONS: UserPermissions = {
  templateExecutive: false,
  templateModern: false,
  buildWithProfile: false,
  pdfExport: false,
  aiAccess: false,
  atsFullInsights: false,
};

export interface AccessSubjectUser {
  tier: UserTier;
  accessLevel: AccessLevel;
  permissions?: UserPermissions;
}

export interface EffectiveAccess {
  templateExecutive: boolean;
  templateModern: boolean;
  buildWithProfile: boolean;
  pdfExport: boolean;
  aiAccess: boolean;
  // Full ATS-score breakdown (all insights) + Spark auto-correct on the
  // free ATS checker tool — premium-only, same tier boundary as
  // buildWithProfile/pdfExport. See src/app/api/ats-score/*.
  atsFullInsights: boolean;
}

// Every gate in the app — template lock, PDF export, Build with Profile,
// Spark AI — reads from this one function, on both the client (for UI
// locks) and the server (for real enforcement). Keeping it in one place
// means the two can't drift out of sync the way they did before.
export function getEffectiveAccess(user: AccessSubjectUser): EffectiveAccess {
  if (user.accessLevel === 'full') {
    return { templateExecutive: true, templateModern: true, buildWithProfile: true, pdfExport: true, aiAccess: true, atsFullInsights: true };
  }
  if (user.accessLevel === 'medium') {
    const p = user.permissions || DEFAULT_PERMISSIONS;
    return {
      templateExecutive: p.templateExecutive,
      templateModern: p.templateModern,
      buildWithProfile: p.buildWithProfile,
      pdfExport: p.pdfExport,
      aiAccess: p.aiAccess,
      atsFullInsights: p.atsFullInsights,
    };
  }
  // limited — the real, plan-driven default.
  // free:     nothing extra.
  // standard: Executive/Modern templates + Spark AI on the resume editor's
  //           own fields, but no Build with Profile and no PDF export.
  // premium:  everything.
  const premium = user.tier === 'premium';
  const standardOrAbove = user.tier === 'standard' || premium;
  return {
    templateExecutive: standardOrAbove,
    templateModern: standardOrAbove,
    buildWithProfile: premium,
    pdfExport: premium,
    aiAccess: standardOrAbove,
    atsFullInsights: premium,
  };
}