import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/adminGuard';
import { getAllTemplateConfigs } from '@/lib/templateConfigService';

// Admin-only. Returns all 3 slot configs, filling in the untouched default
// for any slot that hasn't been customized yet — the admin Templates page
// always has something sensible to show and edit.
export async function GET(req: NextRequest) {
  const check = await requireAdmin(req);
  if (check.error) return check.error;

  const configs = await getAllTemplateConfigs();
  return NextResponse.json({ configs });
}
