import dbConnect from '@/lib/mongodb';
import SiteSettings, { HeroVariant } from '@/models/SiteSettings';

const SETTINGS_KEY = 'homepage';

// Defaults to 'new' when no document exists yet (fresh install, or before
// an admin ever touches this setting) — the redesigned hero/navbar is the
// default per product decision, with the original kept intact behind
// this toggle rather than removed.
export async function getHeroVariant(): Promise<HeroVariant> {
  try {
    await dbConnect();
    const doc = await SiteSettings.findOne({ key: SETTINGS_KEY }).lean<{ heroVariant?: HeroVariant }>();
    return doc?.heroVariant === 'old' ? 'old' : 'new';
  } catch {
    // The homepage should never hard-fail because this one setting read
    // failed (a slow cold start, a transient DB blip) — fall back to the
    // default rather than taking the whole page down with it.
    return 'new';
  }
}

export async function setHeroVariant(variant: HeroVariant): Promise<HeroVariant> {
  await dbConnect();
  const doc = await SiteSettings.findOneAndUpdate(
    { key: SETTINGS_KEY },
    { heroVariant: variant },
    { upsert: true, new: true }
  ).lean<{ heroVariant?: HeroVariant }>();
  return doc?.heroVariant === 'old' ? 'old' : 'new';
}
