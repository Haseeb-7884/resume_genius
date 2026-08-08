import dbConnect from '@/lib/mongodb';
import TemplateConfig, { TemplateConfigSource } from '@/models/TemplateConfig';
import TemplateUpload from '@/models/TemplateUpload';
import {
  ALL_TEMPLATE_SLOTS,
  DEFAULT_TEMPLATE_CONFIGS,
  TemplateStyleConfig,
  TemplateSlot,
  TemplateFontFamily,
  TemplateSectionKey,
} from '@/lib/templateStyle';

// Server-only. The single place that reads admin-saved template styling
// from the DB (falling back to defaults for any slot never customized).
// Used by both the public /api/templates/config route and any Server
// Component that wants the live config directly (e.g. the homepage
// preview) without an extra network hop back to its own API.
export async function getAllTemplateConfigs(): Promise<Record<string, TemplateStyleConfig>> {
  await dbConnect();
  const saved = await TemplateConfig.find({});
  const bySlot = new Map(saved.map((doc) => [doc.slot, doc]));

  const configs: Record<string, TemplateStyleConfig> = {};
  for (const slot of ALL_TEMPLATE_SLOTS) {
    const doc = bySlot.get(slot);
    configs[slot] = doc
      ? {
          slot,
          fontFamily: doc.fontFamily,
          accentColor: doc.accentColor,
          sectionOrder: doc.sectionOrder,
          sidebarPosition: doc.sidebarPosition,
        }
      : DEFAULT_TEMPLATE_CONFIGS[slot];
  }

  return configs;
}

export interface TemplateUploadInfo {
  fileName: string;
  fontFamily: TemplateFontFamily;
  sectionOrder: TemplateSectionKey[];
  createdAt: string;
}

export interface AdminTemplateOverview {
  slot: TemplateSlot;
  // What's actually live right now — identical shape/values to what
  // getAllTemplateConfigs() would return for this slot.
  current: TemplateStyleConfig;
  activeSource: TemplateConfigSource;
  // The admin's saved custom variant, if any — independent of whether
  // it's currently active. null means this slot has no upload yet, so
  // only the system default exists for it.
  upload: TemplateUploadInfo | null;
}

// Admin-only richer view: for each slot, what's live (current + source)
// plus whatever the admin has uploaded (whether or not it's the active
// one right now). Separate from getAllTemplateConfigs() above so the
// public-facing render path never carries this extra admin bookkeeping.
export async function getAdminTemplateOverview(): Promise<Record<string, AdminTemplateOverview>> {
  await dbConnect();
  const [configDocs, uploadDocs] = await Promise.all([
    TemplateConfig.find({}),
    TemplateUpload.find({}),
  ]);
  const configBySlot = new Map(configDocs.map((doc) => [doc.slot, doc]));
  const uploadBySlot = new Map(uploadDocs.map((doc) => [doc.slot, doc]));

  const overview: Record<string, AdminTemplateOverview> = {};
  for (const slot of ALL_TEMPLATE_SLOTS) {
    const configDoc = configBySlot.get(slot);
    const current: TemplateStyleConfig = configDoc
      ? {
          slot,
          fontFamily: configDoc.fontFamily,
          accentColor: configDoc.accentColor,
          sectionOrder: configDoc.sectionOrder,
          sidebarPosition: configDoc.sidebarPosition,
        }
      : DEFAULT_TEMPLATE_CONFIGS[slot];

    const uploadDoc = uploadBySlot.get(slot);

    overview[slot] = {
      slot,
      current,
      activeSource: configDoc?.activeSource ?? 'system',
      upload: uploadDoc
        ? {
            fileName: uploadDoc.fileName,
            fontFamily: uploadDoc.fontFamily,
            sectionOrder: uploadDoc.sectionOrder,
            createdAt: uploadDoc.createdAt.toISOString(),
          }
        : null,
    };
  }

  return overview;
}
