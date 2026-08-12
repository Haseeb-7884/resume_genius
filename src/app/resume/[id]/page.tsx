'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Loader2, Plus, Trash2, Check, Palette, Download, Lock, GripVertical } from 'lucide-react';
import { ResumeData, Experience, Education } from '@/lib/resumeTypes';
import { getTemplateInfo } from '@/lib/templates';
import TemplateRenderer from '@/components/templates/TemplateRenderer';
import TemplatePicker from '@/components/TemplatePicker';
import { getEffectiveAccess, EffectiveAccess } from '@/lib/access';
import RichTextEditor from '@/components/RichTextEditor';
import SparkPanel from '@/components/SparkPanel';
import { TemplateStyleConfig } from '@/lib/templateStyle';

// The 3 draggable content blocks (see the grip handles below). Summary
// stays fixed under Personal Info — it's part of the header block in
// every template, not a separately-movable card in this form — so only
// these three ever get reordered by the user. On every plan: this isn't
// a gated feature, so no access check wraps it.
type MovableSectionKey = 'experience' | 'education' | 'skills';
const DEFAULT_MOVABLE_ORDER: MovableSectionKey[] = ['experience', 'education', 'skills'];

// Reads whatever's stored on the resume (which may be missing on older
// resumes, or — defensively — corrupted/incomplete) and always returns
// exactly the 3 movable keys, each exactly once.
function getMovableOrder(resume: ResumeData): MovableSectionKey[] {
  const stored = (resume.sectionOrder ?? []).filter(
    (k): k is MovableSectionKey => k === 'experience' || k === 'education' || k === 'skills'
  );
  const missing = DEFAULT_MOVABLE_ORDER.filter((k) => !stored.includes(k));
  return [...stored, ...missing];
}

const inputCls = 'w-full px-3.5 py-2.5 border border-line rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition';
const labelCls = 'font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted block mb-1.5';

// Default assumes full access until /api/auth/me responds, so the UI
// doesn't flash locked states while that first fetch is still in flight.
const DEFAULT_ACCESS: EffectiveAccess = {
  templateExecutive: true,
  templateModern: true,
  buildWithProfile: true,
  pdfExport: true,
  aiAccess: true,
  atsFullInsights: true,
};

export default function ResumeEditorPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [resume, setResume] = useState<ResumeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [showTemplatePicker, setShowTemplatePicker] = useState(false);
  const [access, setAccess] = useState<EffectiveAccess>(DEFAULT_ACCESS);
  const [templateConfigs, setTemplateConfigs] = useState<Record<string, TemplateStyleConfig> | null>(null);
  const [sparkCredits, setSparkCredits] = useState(0);
  const [draggedSection, setDraggedSection] = useState<MovableSectionKey | null>(null);

  useEffect(() => {
    fetch('/api/templates/config')
      .then((res) => res.json())
      .then((data) => { if (data?.configs) setTemplateConfigs(data.configs); });

    // Re-fetched on an interval, not just once on mount — an admin-side
    // access/tier/permission change should reach an already-open editor
    // without the user having to log out and back in.
    const refreshAccess = () => {
      fetch('/api/auth/me')
        .then((res) => res.json())
        .then((data) => {
          if (data?.user) {
            setAccess(
              getEffectiveAccess({
                tier: data.user.tier,
                accessLevel: data.user.accessLevel,
                permissions: data.user.permissions,
              })
            );
            setSparkCredits(data.user.aiCredits?.remaining ?? 0);
          }
        });
    };
    refreshAccess();
    const accessInterval = setInterval(refreshAccess, 30000);

    fetch(`/api/resumes/${id}`, { cache: 'no-store' })
      .then((res) => {
        if (res.status === 401) { router.push('/login'); return null; }
        if (!res.ok) { router.push('/dashboard'); return null; }
        return res.json();
      })
      .then((data) => {
        if (data?.resume) setResume(data.resume);
        setLoading(false);
      });

    return () => clearInterval(accessInterval);
  }, [id, router]);

  const save = useCallback(async (updated: ResumeData) => {
    setSaving(true);
    await fetch(`/api/resumes/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    });
    setSaving(false);
    setSavedAt(Date.now());
  }, [id]);

  const update = (updates: Partial<ResumeData>) => {
    if (!resume) return;
    setResume({ ...resume, ...updates });
  };

  const handleBlurSave = () => {
    if (resume) save(resume);
  };

  const handleTemplateSelect = (templateId: string) => {
    if (!resume) return;
    const updated = { ...resume, templateId };
    setResume(updated);
    save(updated);
  };

  const addExperience = () => {
    if (!resume) return;
    update({ experience: [...resume.experience, { company: '', position: '', startDate: '', endDate: '', current: false, bullets: [''] }] });
  };

  const updateExperience = (idx: number, field: keyof Experience, value: string | boolean | string[]) => {
    if (!resume) return;
    const experience = [...resume.experience];
    experience[idx] = { ...experience[idx], [field]: value };
    update({ experience });
  };

  const removeExperience = (idx: number) => {
    if (!resume) return;
    update({ experience: resume.experience.filter((_, i) => i !== idx) });
  };

  const addEducation = () => {
    if (!resume) return;
    update({ education: [...resume.education, { school: '', degree: '', field: '', startDate: '', endDate: '' }] });
  };

  const updateEducation = (idx: number, field: keyof Education, value: string) => {
    if (!resume) return;
    const education = [...resume.education];
    education[idx] = { ...education[idx], [field]: value };
    update({ education });
  };

  const removeEducation = (idx: number) => {
    if (!resume) return;
    update({ education: resume.education.filter((_, i) => i !== idx) });
  };

  // Dropping section `dragged` onto section `target` reorders just the 3
  // movable blocks and saves immediately — same "act right away, don't
  // wait for a blur" pattern as handleTemplateSelect, since there's no
  // natural blur event for a drag gesture. 'summary' always stays pinned
  // first so the header/summary block never moves out from under Personal
  // Info in the form or in any rendered output.
  const handleSectionDrop = (target: MovableSectionKey) => {
    if (!resume || !draggedSection || draggedSection === target) { setDraggedSection(null); return; }
    const current = getMovableOrder(resume);
    const from = current.indexOf(draggedSection);
    const to = current.indexOf(target);
    const next = [...current];
    next.splice(from, 1);
    next.splice(to, 0, draggedSection);
    const updated: ResumeData = { ...resume, sectionOrder: ['summary', ...next] };
    setResume(updated);
    save(updated);
    setDraggedSection(null);
  };

  if (loading || !resume) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-accent" />
      </div>
    );
  }

  const templateInfo = getTemplateInfo(resume.templateId);
  const canUsePdf = access.pdfExport;

  return (
    <div className="min-h-screen">
      <header className="border-b border-line sticky top-0 bg-white z-10">
        <nav className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/dashboard" className="font-[family-name:var(--font-display)] font-semibold text-lg tracking-tight text-graphite">
            Resume<span className="text-accent">Genius</span>
          </Link>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setShowTemplatePicker(true)}
              className="flex items-center gap-1.5 text-sm text-graphite font-medium px-3 py-1.5 rounded-lg hover:bg-cloud transition"
            >
              <Palette className="w-4 h-4" /> {templateInfo.name}
            </button>

            <a
              href={`/api/resumes/${id}/download-docx`}
              className="flex items-center gap-1.5 text-sm text-graphite font-medium px-3 py-1.5 rounded-lg hover:bg-cloud transition"
            >
              <Download className="w-4 h-4" /> Word
            </a>

            {canUsePdf ? (
              <Link
                href={`/resume/${id}/print`}
                className="flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-lg bg-graphite text-white font-medium hover:bg-accent transition"
              >
                <Download className="w-4 h-4" /> PDF
              </Link>
            ) : (
              <span
                title="Upgrade to unlock PDF export"
                className="flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-lg bg-cloud text-muted font-medium opacity-70 cursor-not-allowed"
              >
                <Lock className="w-4 h-4" /> PDF
              </span>
            )}

            <span className="text-xs text-muted flex items-center gap-1.5">
              {saving ? <><Loader2 className="w-3 h-3 animate-spin" /> Saving…</> : savedAt ? <><Check className="w-3 h-3 text-accent" /> Saved</> : null}
            </span>
          </div>
        </nav>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-10 grid lg:grid-cols-2 gap-10">
        {/* Form column */}
        <div className="space-y-10">
          <input
            value={resume.title}
            onChange={(e) => update({ title: e.target.value })}
            onBlur={handleBlurSave}
            className="text-2xl font-[family-name:var(--font-display)] font-semibold text-graphite w-full focus:outline-none border-b-2 border-transparent focus:border-accent pb-1 transition"
          />

          <section>
            <h2 className="font-semibold text-graphite mb-4">Personal Information</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>FULL NAME</label>
                <input className={inputCls} value={resume.personalInfo.fullName} onBlur={handleBlurSave}
                  onChange={(e) => update({ personalInfo: { ...resume.personalInfo, fullName: e.target.value } })} />
              </div>
              <div>
                <label className={labelCls}>EMAIL</label>
                <input className={inputCls} value={resume.personalInfo.email} onBlur={handleBlurSave}
                  onChange={(e) => update({ personalInfo: { ...resume.personalInfo, email: e.target.value } })} />
              </div>
              <div>
                <label className={labelCls}>PHONE</label>
                <input className={inputCls} value={resume.personalInfo.phone} onBlur={handleBlurSave}
                  onChange={(e) => update({ personalInfo: { ...resume.personalInfo, phone: e.target.value } })} />
              </div>
              <div>
                <label className={labelCls}>LOCATION</label>
                <input className={inputCls} value={resume.personalInfo.location} onBlur={handleBlurSave}
                  onChange={(e) => update({ personalInfo: { ...resume.personalInfo, location: e.target.value } })} />
              </div>
            </div>
            <div className="mt-4">
              <label className={labelCls}>SUMMARY</label>
              <RichTextEditor
                value={resume.personalInfo.summary}
                onChange={(html) => update({ personalInfo: { ...resume.personalInfo, summary: html } })}
                onBlur={handleBlurSave}
                placeholder="A short professional summary…"
              />
              {access.aiAccess && (
                <SparkPanel
                  text={resume.personalInfo.summary}
                  field="resume_summary"
                  creditsRemaining={sparkCredits}
                  onCreditsChange={setSparkCredits}
                  onAccept={(rewritten) => {
                    const personalInfo = { ...resume.personalInfo, summary: rewritten };
                    update({ personalInfo });
                    save({ ...resume, personalInfo });
                  }}
                />
              )}
            </div>
          </section>

          {/* Experience/Education/Skills render in whatever order the user
              last dragged them into (default: this order) — drag the grip
              handle next to a section title to move the whole section.
              Available on every plan; nothing here is access-gated. */}
          {getMovableOrder(resume).map((key) => (
            <section
              key={key}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleSectionDrop(key)}
              className={draggedSection === key ? 'opacity-40 transition-opacity' : 'transition-opacity'}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span
                    draggable
                    onDragStart={() => setDraggedSection(key)}
                    onDragEnd={() => setDraggedSection(null)}
                    className="cursor-grab active:cursor-grabbing text-muted hover:text-graphite transition"
                    title="Drag to reorder this section"
                  >
                    <GripVertical className="w-4 h-4" />
                  </span>
                  <h2 className="font-semibold text-graphite">
                    {key === 'experience' ? 'Experience' : key === 'education' ? 'Education' : 'Skills'}
                  </h2>
                </div>
                {key === 'experience' && (
                  <button onClick={addExperience} className="flex items-center gap-1.5 text-sm text-accent font-medium">
                    <Plus className="w-4 h-4" /> Add
                  </button>
                )}
                {key === 'education' && (
                  <button onClick={addEducation} className="flex items-center gap-1.5 text-sm text-accent font-medium">
                    <Plus className="w-4 h-4" /> Add
                  </button>
                )}
              </div>

              {key === 'experience' && (
                <div className="space-y-5">
                  {resume.experience.map((exp, idx) => (
                    <div key={idx} className="border border-line rounded-xl p-5">
                      <div className="flex justify-end mb-2">
                        <button onClick={() => { removeExperience(idx); handleBlurSave(); }} className="text-muted hover:text-red-500 transition">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-4 mb-4">
                        <div>
                          <label className={labelCls}>COMPANY</label>
                          <input className={inputCls} value={exp.company} onBlur={handleBlurSave}
                            onChange={(e) => updateExperience(idx, 'company', e.target.value)} />
                        </div>
                        <div>
                          <label className={labelCls}>POSITION</label>
                          <input className={inputCls} value={exp.position} onBlur={handleBlurSave}
                            onChange={(e) => updateExperience(idx, 'position', e.target.value)} />
                        </div>
                        <div>
                          <label className={labelCls}>START DATE</label>
                          <input type="month" className={inputCls} value={exp.startDate} onBlur={handleBlurSave}
                            onChange={(e) => updateExperience(idx, 'startDate', e.target.value)} />
                        </div>
                        <div>
                          <label className={labelCls}>END DATE</label>
                          <input type="month" className={inputCls} disabled={exp.current} value={exp.current ? '' : exp.endDate} onBlur={handleBlurSave}
                            onChange={(e) => updateExperience(idx, 'endDate', e.target.value)} />
                        </div>
                      </div>
                      <label className="flex items-center gap-2 text-sm text-muted mb-3">
                        <input type="checkbox" checked={exp.current}
                          onChange={(e) => { updateExperience(idx, 'current', e.target.checked); handleBlurSave(); }} />
                        I currently work here
                      </label>
                      <label className={labelCls}>KEY POINTS</label>
                      <textarea rows={3} className={inputCls} value={exp.bullets.join('\n')} onBlur={handleBlurSave}
                        onChange={(e) => updateExperience(idx, 'bullets', e.target.value.split('\n'))}
                        placeholder="One achievement per line…" />
                      {access.aiAccess && (
                        <SparkPanel
                          text={exp.bullets.join('\n')}
                          field="resume_experience_bullets"
                          isPlainText
                          maxTokens={250}
                          creditsRemaining={sparkCredits}
                          onCreditsChange={setSparkCredits}
                          onAccept={(rewritten) => {
                            updateExperience(idx, 'bullets', rewritten.split('\n').map((b) => b.trim()).filter(Boolean));
                            handleBlurSave();
                          }}
                        />
                      )}
                    </div>
                  ))}
                  {resume.experience.length === 0 && <p className="text-sm text-muted">No experience added yet.</p>}
                </div>
              )}

              {key === 'education' && (
                <div className="space-y-5">
                  {resume.education.map((edu, idx) => (
                    <div key={idx} className="border border-line rounded-xl p-5">
                      <div className="flex justify-end mb-2">
                        <button onClick={() => { removeEducation(idx); handleBlurSave(); }} className="text-muted hover:text-red-500 transition">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <label className={labelCls}>SCHOOL</label>
                          <input className={inputCls} value={edu.school} onBlur={handleBlurSave}
                            onChange={(e) => updateEducation(idx, 'school', e.target.value)} />
                        </div>
                        <div>
                          <label className={labelCls}>DEGREE</label>
                          <input className={inputCls} value={edu.degree} onBlur={handleBlurSave}
                            onChange={(e) => updateEducation(idx, 'degree', e.target.value)} />
                        </div>
                        <div>
                          <label className={labelCls}>FIELD OF STUDY</label>
                          <input className={inputCls} value={edu.field} onBlur={handleBlurSave}
                            onChange={(e) => updateEducation(idx, 'field', e.target.value)} />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className={labelCls}>START</label>
                            <input type="month" className={inputCls} value={edu.startDate} onBlur={handleBlurSave}
                              onChange={(e) => updateEducation(idx, 'startDate', e.target.value)} />
                          </div>
                          <div>
                            <label className={labelCls}>END</label>
                            <input type="month" className={inputCls} value={edu.endDate} onBlur={handleBlurSave}
                              onChange={(e) => updateEducation(idx, 'endDate', e.target.value)} />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                  {resume.education.length === 0 && <p className="text-sm text-muted">No education added yet.</p>}
                </div>
              )}

              {key === 'skills' && (
                <>
                  <label className={labelCls}>COMMA-SEPARATED</label>
                  <input
                    className={inputCls}
                    value={resume.skills.join(', ')}
                    onBlur={handleBlurSave}
                    onChange={(e) => update({ skills: e.target.value.split(',').map((s) => s.trim()) })}
                    placeholder="React, TypeScript, Figma…"
                  />
                </>
              )}
            </section>
          ))}
        </div>

        {/* Live preview column */}
        <div className="hidden lg:block">
          <div className="sticky top-24">
            <div className="rounded-2xl border border-line overflow-hidden shadow-sm bg-cloud p-4" style={{ height: '75vh' }}>
              <div className="w-full h-full overflow-auto flex justify-center">
                <div style={{ transform: 'scale(0.62)', transformOrigin: 'top center' }}>
                  <div className="shadow-2xl">
                    <TemplateRenderer data={resume} style={templateConfigs?.[resume.templateId]} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showTemplatePicker && (
        <TemplatePicker
          currentTemplateId={resume.templateId}
          access={access}
          onSelect={handleTemplateSelect}
          onClose={() => setShowTemplatePicker(false)}
        />
      )}
    </div>
  );
}