import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/adminGuard';
import { getAdminTemplateOverview } from '@/lib/templateConfigService';

// Admin-only. Returns, per slot: what's live now, which source it came
// from (system default vs admin upload), and the admin's saved upload
// metadata if one exists — everything the admin Templates page needs to
// render both the manual editor and the upload/activate controls.
export async function GET(req: NextRequest) {
  const check = await requireAdmin(req);
  if (check.error) return check.error;

  const overview = await getAdminTemplateOverview();
  return NextResponse.json({ overview });
}
