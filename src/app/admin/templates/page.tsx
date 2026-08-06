'use client';

import { useEffect, useState } from 'react';
import { Loader2, Check, RotateCcw } from 'lucide-react';
import TemplateRenderer from '@/components/templates/TemplateRenderer';
import {
  TemplateSlot,
  TemplateStyleConfig,
  TemplateSectionKey,
  FONT_FAMILY_OPTIONS,
  SECTION_LABELS,
  DEFAULT_TEMPLATE_CONFIGS,
  SAMPLE_RESUME_FOR_PREVIEW,
  isValidHexColor,
} from '@/lib/templateStyle';
import { TEMPLATES } from '@/lib/templates';

export default function AdminTemplatesPage() {
  const [configs, setConfigs] = useState<Record<TemplateSlot, TemplateStyleConfig> | null>(null);
  const [activeSlot, setActiveSlot] = useState<TemplateSlot>('minimal');
  const [draft, setDraft] = useState<TemplateStyleConfig | null>(null);
  const [colorInput, setColorInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/admin/templates')
      .then((res) => res.json())
      .then((data) => {
        if (data?.configs) {
          setConfigs(data.configs);
          setDraft(data.configs.minimal);
          setColorInput(data.configs.minimal.accentColor);
        }
        setLoading(false);
      });
  }, []);

  const switchSlot = (slot: TemplateSlot) => {
    setActiveSlot(slot);
    const next = configs?.[slot] || DEFAULT_TEMPLATE_CONFIGS[slot];
    setDraft(next);
    setColorInput(next.accentColor);
    setError(null);
    setSavedAt(null);
  };

  // Modern's layout only lets Summary/Experience move relative to each
  // other in the main column — Skills/Education stay pinned to the
  // sidebar. Rebuilding the full order preserves wherever those other
  // keys sit, so this works regardless of how they're interleaved.
  const reorderableSections: TemplateSectionKey[] =
    !draft ? [] : activeSlot === 'modern'
      ? draft.sectionOrder.filter((k) => k === 'summary' || k === 'experience')
      : draft.sectionOrder;

  const moveSection = (key: TemplateSectionKey, direction: -1 | 1) => {
    if (!draft) return;
    const subset = reorderableSections;
    const idx = subset.indexOf(key);
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= subset.length) return;

    const newSubset = [...subset];
    [newSubset[idx], newSubset[targetIdx]] = [newSubset[targetIdx], newSubset[idx]];

    let cursor = 0;
    const rebuilt = draft.sectionOrder.map((k) => (subset.includes(k) ? newSubset[cursor++] : k));
    setDraft({ ...draft, sectionOrder: rebuilt });
  };

  const handleSave = async () => {
    if (!draft) return;
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/admin/templates/${activeSlot}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(draft),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) { setError(data.error || 'Something went wrong'); return; }
    setConfigs((prev) => (prev ? { ...prev, [activeSlot]: data.config } : prev));
    setDraft(data.config);
    setSavedAt(Date.now());
  };

  const handleReset = () => {
    const def = DEFAULT_TEMPLATE_CONFIGS[activeSlot];
    setDraft(def);
    setColorInput(def.accentColor);
  };

  if (loading || !draft) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-accent" /></div>;
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 lg:py-16">
      <p className="font-[family-name:var(--font-data)] text-xs tracking-[0.2em] text-accent font-semibold mb-3">ADMIN PANEL</p>
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold text-graphite mb-2">Templates</h1>
      <p className="text-sm text-muted mb-8 max-w-2xl">
        Customize the font, accent color, and section order for each of the 3 templates users see. Changes apply immediately to every resume on that template — there&apos;s no per-user opt-out.
      </p>

      <div className="flex items-center gap-2 mb-8">
        {TEMPLATES.map((t) => (
          <button
            key={t.id}
            onClick={() => switchSlot(t.id as TemplateSlot)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
              activeSlot === t.id ? 'bg-graphite text-white' : 'border border-line text-muted hover:text-graphite'
            }`}
          >
            {t.name}
          </button>
        ))}
      </div>

      {error && <div className="mb-6 px-4 py-3 rounded-xl bg-red-50 text-red-600 text-sm max-w-2xl">{error}</div>}

      <div className="grid lg:grid-cols-[380px_1fr] gap-8">
        <div className="space-y-6">
          <div className="border border-line rounded-2xl p-5">
            <label className="font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted block mb-2">FONT</label>
            <select
              value={draft.fontFamily}
              onChange={(e) => setDraft({ ...draft, fontFamily: e.target.value as TemplateStyleConfig['fontFamily'] })}
              className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition"
            >
              {FONT_FAMILY_OPTIONS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
          </div>

          <div className="border border-line rounded-2xl p-5">
            <label className="font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted block mb-2">ACCENT COLOR</label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={isValidHexColor(colorInput) ? colorInput : draft.accentColor}
                onChange={(e) => { setColorInput(e.target.value); setDraft({ ...draft, accentColor: e.target.value }); }}
                className="w-11 h-11 rounded-lg border border-line cursor-pointer"
              />
              <input
                value={colorInput}
                onChange={(e) => {
                  setColorInput(e.target.value);
                  if (isValidHexColor(e.target.value)) setDraft({ ...draft, accentColor: e.target.value });
                }}
                placeholder="#00C2A8"
                className="flex-1 px-3.5 py-2.5 border border-line rounded-lg text-sm font-[family-name:var(--font-data)] focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition"
              />
            </div>
            {!isValidHexColor(colorInput) && <p className="text-xs text-red-500 mt-1.5">Must be a hex color like #00C2A8</p>}
          </div>

          {activeSlot === 'modern' && (
            <div className="border border-line rounded-2xl p-5">
              <label className="font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted block mb-2">SIDEBAR POSITION</label>
              <div className="flex gap-2">
                {(['left', 'right'] as const).map((pos) => (
                  <button
                    key={pos}
                    onClick={() => setDraft({ ...draft, sidebarPosition: pos })}
                    className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium capitalize transition ${
                      draft.sidebarPosition === pos ? 'bg-graphite text-white' : 'border border-line text-muted hover:text-graphite'
                    }`}
                  >
                    {pos}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="border border-line rounded-2xl p-5">
            <label className="font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted block mb-2">
              SECTION ORDER {activeSlot === 'modern' && <span className="text-muted/70">(main column only)</span>}
            </label>
            {activeSlot === 'modern' && (
              <p className="text-xs text-muted mb-3">
                Skills and Education stay pinned to the sidebar in that order — only Summary/Experience order in the main column is adjustable here.
              </p>
            )}
            <div className="space-y-1.5">
              {reorderableSections.map((key, i) => (
                <div key={key} className="flex items-center justify-between px-3.5 py-2.5 border border-line rounded-lg text-sm">
                  <span className="text-graphite font-medium">{SECTION_LABELS[key]}</span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => moveSection(key, -1)}
                      disabled={i === 0}
                      className="p-1 text-muted hover:text-graphite disabled:opacity-30 transition"
                      aria-label="Move up"
                    >
                      ▲
                    </button>
                    <button
                      onClick={() => moveSection(key, 1)}
                      disabled={i === reorderableSections.length - 1}
                      className="p-1 text-muted hover:text-graphite disabled:opacity-30 transition"
                      aria-label="Move down"
                    >
                      ▼
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleSave}
              disabled={saving || !isValidHexColor(colorInput)}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-graphite text-white rounded-xl font-medium hover:bg-accent transition disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : savedAt ? <Check className="w-4 h-4" /> : null}
              {saving ? 'Saving…' : savedAt ? 'Saved' : 'Save changes'}
            </button>
            <button
              onClick={handleReset}
              className="flex items-center gap-1.5 px-4 py-2.5 border border-line rounded-xl text-sm font-medium text-muted hover:text-graphite hover:bg-cloud transition"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          </div>
        </div>

        <div className="border border-line rounded-2xl bg-cloud p-4 flex justify-center overflow-auto" style={{ minHeight: '600px' }}>
          <div style={{ transform: 'scale(0.62)', transformOrigin: 'top center' }}>
            <div className="shadow-2xl">
              <TemplateRenderer data={{ ...SAMPLE_RESUME_FOR_PREVIEW, templateId: activeSlot }} style={draft} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
