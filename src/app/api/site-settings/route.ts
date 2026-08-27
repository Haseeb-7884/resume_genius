import { NextResponse } from 'next/server';
import { getHeroVariant } from '@/lib/siteSettingsService';

// Public, read-only — just tells the homepage which hero/navbar variant
// to render server-side. Nothing sensitive here, same reasoning as the
// public /api/templates/config route.
export async function GET() {
  const heroVariant = await getHeroVariant();
  return NextResponse.json({ heroVariant });
}
