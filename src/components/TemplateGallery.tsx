'use client';

import { useEffect, useState } from 'react';
import TemplatePreviewThumbnail from '@/components/TemplatePreviewThumbnail';
import { SAMPLE_RESUME_FOR_PREVIEW, DEFAULT_TEMPLATE_CONFIGS, TemplateStyleConfig, TemplateSlot } from '@/lib/templateStyle';

// Renders the actual template components (same TemplateRenderer the resume
// editor, print page, and admin preview use) with sample data, instead of
// hand-drawn placeholder shapes — so what a visitor sees here is exactly
// what they'll get, not an approximation that can drift out of sync.
// Fetches the same public, admin-editable style config the editor/print
// page use, so an admin's font/color/section-order change shows up here
// too. Client-side fetch (not a server data fetch in the page component)
// to match how every other page in this app talks to the DB — through
// /api/ routes — rather than reading Mongo directly during a static build.
const CARDS: { slot: TemplateSlot; label: string; badgeClass: string; badgeLabel: string }[] = [
  { slot: 'minimal', label: 'Minimal', badgeClass: 'bg-graphite/5 text-muted', badgeLabel: 'Free' },
  { slot: 'executive', label: 'Executive', badgeClass: 'bg-accent/10 text-accent', badgeLabel: 'Standard' },
  { slot: 'modern', label: 'Modern', badgeClass: 'bg-accent/10 text-accent', badgeLabel: 'Standard' },
];

export default function TemplateGallery() {
  const [configs, setConfigs] = useState<Record<string, TemplateStyleConfig>>(DEFAULT_TEMPLATE_CONFIGS);

  useEffect(() => {
    fetch('/api/templates/config')
      .then((res) => res.json())
      .then((data) => {
        if (data?.configs) setConfigs(data.configs);
      })
      .catch(() => {
        // Falls back to the already-set defaults — still shows the real
        // template shape, just without any admin customization applied.
      });
  }, []);

  return (
    <div className="grid sm:grid-cols-3 gap-6">
      {CARDS.map((card) => (
        <div
          key={card.slot}
          className="group rounded-2xl border border-line bg-white overflow-hidden transition hover:border-graphite/20 hover:-translate-y-1 hover:shadow-xl hover:shadow-graphite/10"
        >
          <div className="bg-cloud relative overflow-hidden">
            <div className="transition duration-300 group-hover:scale-[1.03]">
              <TemplatePreviewThumbnail
                data={{ ...SAMPLE_RESUME_FOR_PREVIEW, templateId: card.slot }}
                style={configs[card.slot]}
              />
            </div>
            <div className="absolute inset-0 bg-graphite/0 group-hover:bg-graphite/5 transition pointer-events-none" />
          </div>
          <div className="p-4 flex items-center justify-between border-t border-line">
            <span className="font-semibold text-graphite text-sm">{card.label}</span>
            <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${card.badgeClass}`}>{card.badgeLabel}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
