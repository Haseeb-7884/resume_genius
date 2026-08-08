import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import TemplateConfig from '@/models/TemplateConfig';
import TemplateUpload from '@/models/TemplateUpload';
import { requireAdmin } from '@/lib/adminGuard';
import { isValidTemplateSlot, DEFAULT_TEMPLATE_CONFIGS } from '@/lib/templateStyle';
import {
  TemplateUploadError,
  validateUploadFile,
  precheckDocument,
  analyzeWithSpark,
} from '@/lib/templateUploadAnalysis';
import { extractTextFromDocx } from '@/lib/docxText';
import { AiNotConfiguredError } from '@/lib/ai/config';

// Admin-only. Accepts one .docx sample per request, analyzes it (a cheap
// deterministic pre-check first, then one small Spark call — see
// templateUploadAnalysis.ts), and on success saves it as this slot's
// admin-uploaded variant, auto-activating it immediately. At most one
// admin upload per slot at a time — replacing one means deleting it first
// (DELETE below), never a silent overwrite.
export async function POST(req: NextRequest, { params }: { params: Promise<{ slot: string }> }) {
  const check = await requireAdmin(req);
  if (check.error) return check.error;

  const { slot } = await params;
  if (!isValidTemplateSlot(slot)) {
    return NextResponse.json({ error: 'Unknown template slot' }, { status: 400 });
  }

  await dbConnect();

  const existing = await TemplateUpload.findOne({ slot });
  if (existing) {
    return NextResponse.json(
      { error: `You already have a custom template for ${slot}. Delete it before uploading a new one.` },
      { status: 409 }
    );
  }

  const formData = await req.formData().catch(() => null);
  const file = formData?.get('file');
  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: 'No file was uploaded.' }, { status: 400 });
  }

  try {
    validateUploadFile(file);

    const buffer = Buffer.from(await file.arrayBuffer());
    const text = await extractTextFromDocx(buffer);

    const pre = precheckDocument(text, slot);
    if (!pre.ok) {
      return NextResponse.json({ error: pre.reason }, { status: 422 });
    }

    const analysis = await analyzeWithSpark(text, slot);

    const upload = await TemplateUpload.create({
      slot,
      fileName: file.name,
      fontFamily: analysis.fontFamily,
      sectionOrder: analysis.sectionOrder,
    });

    const base = (await TemplateConfig.findOne({ slot })) || DEFAULT_TEMPLATE_CONFIGS[slot];
    const config = await TemplateConfig.findOneAndUpdate(
      { slot },
      {
        slot,
        fontFamily: analysis.fontFamily,
        sectionOrder: analysis.sectionOrder,
        accentColor: base.accentColor,
        sidebarPosition: base.sidebarPosition,
        activeSource: 'admin',
      },
      { new: true, upsert: true }
    );

    return NextResponse.json({
      upload: { fileName: upload.fileName, fontFamily: upload.fontFamily, sectionOrder: upload.sectionOrder, createdAt: upload.createdAt.toISOString() },
      config: {
        slot: config.slot,
        fontFamily: config.fontFamily,
        accentColor: config.accentColor,
        sectionOrder: config.sectionOrder,
        sidebarPosition: config.sidebarPosition,
        activeSource: config.activeSource,
      },
    });
  } catch (err) {
    if (err instanceof TemplateUploadError) {
      return NextResponse.json({ error: err.message }, { status: 422 });
    }
    if (err instanceof AiNotConfiguredError) {
      return NextResponse.json({ error: 'Spark isn\'t configured on this deployment, so uploads can\'t be analyzed right now.' }, { status: 503 });
    }
    return NextResponse.json({ error: 'Something went wrong analyzing this file. Please try again.' }, { status: 500 });
  }
}

// Removes the admin's uploaded variant for this slot. If it was the active
// one, this slot falls back to the system default immediately.
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ slot: string }> }) {
  const check = await requireAdmin(req);
  if (check.error) return check.error;

  const { slot } = await params;
  if (!isValidTemplateSlot(slot)) {
    return NextResponse.json({ error: 'Unknown template slot' }, { status: 400 });
  }

  await dbConnect();
  await TemplateUpload.deleteOne({ slot });

  const existingConfig = await TemplateConfig.findOne({ slot });
  let config = existingConfig;
  if (existingConfig?.activeSource === 'admin') {
    const fallback = DEFAULT_TEMPLATE_CONFIGS[slot];
    config = await TemplateConfig.findOneAndUpdate(
      { slot },
      {
        slot,
        fontFamily: fallback.fontFamily,
        accentColor: existingConfig.accentColor,
        sectionOrder: fallback.sectionOrder,
        sidebarPosition: existingConfig.sidebarPosition,
        activeSource: 'system',
      },
      { new: true, upsert: true }
    );
  }

  return NextResponse.json({
    config: config
      ? {
          slot: config.slot,
          fontFamily: config.fontFamily,
          accentColor: config.accentColor,
          sectionOrder: config.sectionOrder,
          sidebarPosition: config.sidebarPosition,
          activeSource: config.activeSource,
        }
      : null,
  });
}
