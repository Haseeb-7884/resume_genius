'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2, Check, RotateCcw, Upload, Trash2, Sparkles, AlertCircle } from 'lucide-react';
import TemplateRenderer from '@/components/templates/TemplateRenderer';
import {
  TemplateSlot,
  TemplateStyleConfig,
  TemplateSectionKey,
  FONT_FAMILY_OPTIONS,
  SECTION_LABELS,
  DEFAULT_TEMPLATE_CONFIGS,
  SAMPLE_RESUME_FOR_PREVIEW,
  TEMPLATE_UPLOAD_REQUIREMENTS,
  REQUIRED_SECTIONS_FOR_UPLOAD,
  isValidHexColor,
} from '@/lib/templateStyle';
import { TEMPLATES } from '@/lib/templates';

interface UploadInfo {
  fileName: string;
  fontFamily: string;
  sectionOrder: TemplateSectionKey[];
  createdAt: string;
}

interface SlotOverview {
  slot: TemplateSlot;
  current: TemplateStyleConfig;
  activeSource: 'system' | 'admin';
  upload: UploadInfo | null;
}

export default function AdminTemplatesPage() {
  const [overview, setOverview] = useState<Record<TemplateSlot, SlotOverview> | null>(null);
  const [activeSlot, setActiveSlot] = useState<TemplateSlot>('minimal');
  const [draft, setDraft] = useState<TemplateStyleConfig | null>(null);
  const [colorInput, setColorInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [activating, setActivating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch('/api/admin/templates')
      .then((res) => res.json())
      .then((data) => {
        if (data?.overview) {
          setOverview(data.overview);
          setDraft(data.overview.minimal.current);
          setColorInput(data.overview.minimal.current.accentColor);
        }
        setLoading(false);
      });
  }, []);

  const switchSlot = (slot: TemplateSlot) => {
    setActiveSlot(slot);
    const next = overview?.[slot]?.current || DEFAULT_TEMPLATE_CONFIGS[slot];
    setDraft(next);
    setColorInput(next.accentColor);
    setError(null);
    setSavedAt(null);
    setUploadError(null);
  };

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
    setOverview((prev) => prev && { ...prev, [activeSlot]: { ...prev[activeSlot], current: data.config } });
    setDraft(data.config);
    setSavedAt(Date.now());
  };

  const handleReset = () => {
    const def = DEFAULT_TEMPLATE_CONFIGS[activeSlot];
    setDraft(def);
    setColorInput(def.accentColor);
  };

  const handleUpload = async (file: File) => {
    setUploading(true);
    setUploadError(null);
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`/api/admin/templates/${activeSlot}/upload`, { method: 'POST', body: formData });
    const data = await res.json();
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (!res.ok) { setUploadError(data.error || 'Upload failed.'); return; }
    setOverview((prev) => prev && {
      ...prev,
      [activeSlot]: { ...prev[activeSlot], current: data.config, activeSource: data.config.activeSource, upload: data.upload },
    });
    setDraft(data.config);
    setColorInput(data.config.accentColor);
  };

  const handleDeleteUpload = async () => {
    setDeleting(true);
    setUploadError(null);
    const res = await fetch(`/api/admin/templates/${activeSlot}/upload`, { method: 'DELETE' });
    const data = await res.json();
    setDeleting(false);
    if (!res.ok) { setUploadError(data.error || 'Could not delete this upload.'); return; }
    setOverview((prev) => prev && {
      ...prev,
      [activeSlot]: { ...prev[activeSlot], current: data.config, activeSource: data.config.activeSource, upload: null },
    });
    setDraft(data.config);
    setColorInput(data.config.accentColor);
  };

  const handleActivate = async (source: 'system' | 'admin') => {
    setActivating(true);
    setUploadError(null);
    const res = await fetch(`/api/admin/templates/${activeSlot}/activate`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source }),
    });
    const data = await res.json();
    setActivating(false);
    if (!res.ok) { setUploadError(data.error || 'Could not switch.'); return; }
    setOverview((prev) => prev && {
      ...prev,
      [activeSlot]: { ...prev[activeSlot], current: data.config, activeSource: data.config.activeSource },
    });
    setDraft(data.config);
    setColorInput(data.config.accentColor);
  };

  if (loading || !draft || !overview) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-accent" /></div>;
  }

  const slotOverview = overview[activeSlot];

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 lg:py-16">
      <p className="font-[family-name:var(--font-data)] text-xs tracking-[0.2em] text-accent font-semibold mb-3">ADMIN PANEL</p>
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold text-graphite mb-2">Templates</h1>
      <p className="text-sm text-muted mb-8 max-w-2xl">
        Customize the font, accent color, and section order for each of the 3 templates users see, or upload your own sample per type. Changes apply immediately to every resume on that template — there&apos;s no per-user opt-out.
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
          {/* Live source indicator + switch */}
          <div className="border border-line rounded-2xl p-5">
            <label className="font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted block mb-2">CURRENTLY LIVE</label>
            <div className="flex items-center gap-2 mb-3">
              <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${slotOverview.activeSource === 'admin' ? 'bg-accent/10 text-accent' : 'bg-graphite/5 text-muted'}`}>
                {slotOverview.activeSource === 'admin' ? 'Your uploaded template' : 'System default'}
              </span>
            </div>
            {slotOverview.upload && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleActivate('system')}
                  disabled={activating || slotOverview.activeSource === 'system'}
                  className="flex-1 px-3 py-2 rounded-lg text-xs font-medium border border-line text-graphite hover:bg-cloud transition disabled:opacity-40"
                >
                  Use system default
                </button>
                <button
                  onClick={() => handleActivate('admin')}
                  disabled={activating || slotOverview.activeSource === 'admin'}
                  className="flex-1 px-3 py-2 rounded-lg text-xs font-medium border border-line text-graphite hover:bg-cloud transition disabled:opacity-40"
                >
                  Use my upload
                </button>
              </div>
            )}
          </div>

          {/* Upload */}
          <div className="border border-line rounded-2xl p-5">
            <label className="font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted flex items-center gap-1.5 mb-3">
              <Sparkles className="w-3 h-3 text-accent" /> UPLOAD A CUSTOM TEMPLATE
            </label>

            {/* Requirements — deliberately loud: this is the #1 reason uploads
                get rejected, so it needs to be unmissable before the admin
                picks a file, not a line of muted small print. */}
            <div className="rounded-xl border border-accent/25 bg-accent/[0.06] p-4 mb-4">
              <p className="text-xs font-semibold text-graphite mb-1.5 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 text-accent" /> Requirements for this template
              </p>
              <p className="text-xs text-graphite/80 leading-relaxed mb-3">{TEMPLATE_UPLOAD_REQUIREMENTS[activeSlot]}</p>
              <div className="flex flex-wrap gap-1.5 mb-3">
                {REQUIRED_SECTIONS_FOR_UPLOAD[activeSlot].map((key) => (
                  <span key={key} className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white border border-accent/30 text-[11px] font-medium text-graphite">
                    <Check className="w-3 h-3 text-accent" /> Must include: {SECTION_LABELS[key]}
                  </span>
                ))}
              </div>
              <p className="text-[11px] text-graphite/60">.docx file only &middot; under 5MB &middot; Spark rejects anything missing a required section above and asks for a re-upload.</p>
            </div>

            {slotOverview.upload ? (
              <div className="flex items-center justify-between px-3.5 py-2.5 bg-cloud rounded-lg mb-2">
                <div className="min-w-0">
                  <p className="text-sm text-graphite font-medium truncate">{slotOverview.upload.fileName}</p>
                  <p className="text-[11px] text-muted">
                    Uploaded {new Date(slotOverview.upload.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </p>
                </div>
                <button
                  onClick={handleDeleteUpload}
                  disabled={deleting}
                  className="p-2 text-muted hover:text-red-500 transition shrink-0"
                  aria-label="Delete upload"
                >
                  {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                </button>
              </div>
            ) : (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".docx"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) handleUpload(f); }}
                  disabled={uploading}
                  className="hidden"
                  id="template-upload-input"
                />
                <label
                  htmlFor="template-upload-input"
                  className={`flex items-center justify-center gap-2 px-4 py-2.5 border border-dashed border-line rounded-xl text-sm text-muted hover:bg-cloud hover:text-graphite transition cursor-pointer ${uploading ? 'opacity-50 pointer-events-none' : ''}`}
                >
                  {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  {uploading ? 'Analyzing…' : 'Upload .docx sample'}
                </label>
              </>
            )}
            {uploadError && (
              <div className="flex items-start gap-1.5 mt-2 text-xs text-red-500">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" /> {uploadError}
              </div>
            )}
            <p className="text-[11px] text-muted mt-2">
              Only one custom upload per template — delete the current one before uploading a replacement. Spark checks it against the requirements above and picks a matching font and section order; you can fine-tune color and layout below either way.
            </p>
          </div>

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
