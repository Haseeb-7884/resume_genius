import dbConnect from '@/lib/mongodb';
import TemplateConfig from '@/models/TemplateConfig';
import { ALL_TEMPLATE_SLOTS, DEFAULT_TEMPLATE_CONFIGS, TemplateStyleConfig } from '@/lib/templateStyle';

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
