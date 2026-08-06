import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import TemplateConfig from '@/models/TemplateConfig';
import { requireAdmin } from '@/lib/adminGuard';
import {
  isValidTemplateSlot,
  isValidFontFamily,
  isValidHexColor,
  isValidSectionOrder,
  isValidSidebarPosition,
  DEFAULT_TEMPLATE_CONFIGS,
} from '@/lib/templateStyle';

// Admin-only. Every field is validated against a fixed allow-list or a
// strict hex-color pattern before it's written — this endpoint can never be
// used to store arbitrary code or markup, regardless of what's sent.
export async function PUT(req: NextRequest, { params }: { params: Promise<{ slot: string }> }) {
  const check = await requireAdmin(req);
  if (check.error) return check.error;

  const { slot } = await params;
  if (!isValidTemplateSlot(slot)) {
    return NextResponse.json({ error: 'Unknown template slot' }, { status: 400 });
  }

  const body = await req.json().catch(() => ({}));
  const fallback = DEFAULT_TEMPLATE_CONFIGS[slot];

  const fontFamily = body.fontFamily ?? fallback.fontFamily;
  const accentColor = body.accentColor ?? fallback.accentColor;
  const sectionOrder = body.sectionOrder ?? fallback.sectionOrder;
  const sidebarPosition = body.sidebarPosition ?? fallback.sidebarPosition;

  if (!isValidFontFamily(fontFamily)) {
    return NextResponse.json({ error: 'Invalid fontFamily' }, { status: 400 });
  }
  if (!isValidHexColor(accentColor)) {
    return NextResponse.json({ error: 'accentColor must be a hex color like #00C2A8' }, { status: 400 });
  }
  if (!isValidSectionOrder(sectionOrder)) {
    return NextResponse.json({ error: 'sectionOrder must include each of summary/experience/education/skills exactly once' }, { status: 400 });
  }
  if (!isValidSidebarPosition(sidebarPosition)) {
    return NextResponse.json({ error: 'sidebarPosition must be "left" or "right"' }, { status: 400 });
  }

  await dbConnect();
  const doc = await TemplateConfig.findOneAndUpdate(
    { slot },
    { slot, fontFamily, accentColor, sectionOrder, sidebarPosition },
    { new: true, upsert: true }
  );

  return NextResponse.json({
    config: {
      slot: doc.slot,
      fontFamily: doc.fontFamily,
      accentColor: doc.accentColor,
      sectionOrder: doc.sectionOrder,
      sidebarPosition: doc.sidebarPosition,
    },
  });
}
