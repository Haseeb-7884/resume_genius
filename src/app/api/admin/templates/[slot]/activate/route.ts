import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import TemplateConfig from '@/models/TemplateConfig';
import TemplateUpload from '@/models/TemplateUpload';
import { requireAdmin } from '@/lib/adminGuard';
import { isValidTemplateSlot, DEFAULT_TEMPLATE_CONFIGS } from '@/lib/templateStyle';

// Admin-only. Switches which saved variant (system default vs the admin's
// uploaded template) is live for a slot, without needing to re-upload or
// delete anything — both stay saved, this just flips which one is served.
export async function PUT(req: NextRequest, { params }: { params: Promise<{ slot: string }> }) {
  const check = await requireAdmin(req);
  if (check.error) return check.error;

  const { slot } = await params;
  if (!isValidTemplateSlot(slot)) {
    return NextResponse.json({ error: 'Unknown template slot' }, { status: 400 });
  }

  const body = await req.json().catch(() => ({}));
  if (body.source !== 'system' && body.source !== 'admin') {
    return NextResponse.json({ error: 'source must be "system" or "admin"' }, { status: 400 });
  }

  await dbConnect();

  let config;
  if (body.source === 'system') {
    const fallback = DEFAULT_TEMPLATE_CONFIGS[slot];
    config = await TemplateConfig.findOneAndUpdate(
      { slot },
      { ...fallback, slot, activeSource: 'system' },
      { new: true, upsert: true }
    );
  } else {
    const upload = await TemplateUpload.findOne({ slot });
    if (!upload) {
      return NextResponse.json({ error: 'No custom upload exists for this slot yet.' }, { status: 400 });
    }
    const existing = await TemplateConfig.findOne({ slot });
    const base = existing || DEFAULT_TEMPLATE_CONFIGS[slot];
    config = await TemplateConfig.findOneAndUpdate(
      { slot },
      {
        slot,
        fontFamily: upload.fontFamily,
        sectionOrder: upload.sectionOrder,
        accentColor: base.accentColor,
        sidebarPosition: base.sidebarPosition,
        activeSource: 'admin',
      },
      { new: true, upsert: true }
    );
  }

  return NextResponse.json({
    config: {
      slot: config.slot,
      fontFamily: config.fontFamily,
      accentColor: config.accentColor,
      sectionOrder: config.sectionOrder,
      sidebarPosition: config.sidebarPosition,
      activeSource: config.activeSource,
    },
  });
}
