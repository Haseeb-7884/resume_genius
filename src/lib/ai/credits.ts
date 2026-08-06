import { UserTier } from '@/models/User';

// Placeholder allowances until real billing periods exist (see payment
// layer notes — checkout doesn't auto-upgrade a tier yet either). Credits
// cap everyone, not just free users, since CPU-only hosting can't absorb
// unlimited generative calls regardless of who's asking.
export const CREDIT_GRANT_BY_TIER: Record<UserTier, number> = {
  free: 0,
  standard: 10,
  premium: 20,
};

// accessLevel: 'full' means "everything unlocked" everywhere else in the
// app, so it gets a generous grant here too — but even full access isn't
// literally unlimited AI usage, since the underlying compute is still
// finite. Adjust this constant, not the callers, if that number needs to
// change.
export const FULL_ACCESS_CREDIT_GRANT = 100;
