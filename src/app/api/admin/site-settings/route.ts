import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/adminGuard';
import { getHeroVariant, setHeroVariant } from '@/lib/siteSettingsService';

export async function GET(req: NextRequest) {
  const check = await requireAdmin(req);
  if (check.error) return check.error;

  const heroVariant = await getHeroVariant();
  return NextResponse.json({ heroVariant });
}

export async function PUT(req: NextRequest) {
  const check = await requireAdmin(req);
  if (check.error) return check.error;

  const body = await req.json().catch(() => null);
  if (body?.heroVariant !== 'old' && body?.heroVariant !== 'new') {
    return NextResponse.json({ error: 'heroVariant must be "old" or "new"' }, { status: 400 });
  }

  const heroVariant = await setHeroVariant(body.heroVariant);
  return NextResponse.json({ heroVariant });
}
