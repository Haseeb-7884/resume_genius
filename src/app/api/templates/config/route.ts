import { NextResponse } from 'next/server';
import { getAllTemplateConfigs } from '@/lib/templateConfigService';

// Public, read-only — this is styling data (fonts/colors/section order),
// not anything sensitive, and the resume editor's live preview, the print
// page, and the homepage template gallery all need it without adding an
// auth round-trip.
export async function GET() {
  const configs = await getAllTemplateConfigs();
  return NextResponse.json({ configs });
}
