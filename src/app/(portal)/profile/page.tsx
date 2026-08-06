'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Plus, Trash2, Check, User as UserIcon, Briefcase, GraduationCap, Sparkles, ChevronDown, Circle, Upload } from 'lucide-react';
import { Experience, Education } from '@/lib/resumeTypes';
import { getEffectiveAccess } from '@/lib/access';
import { usePortalUser } from '@/components/PortalContext';
import RichTextEditor from '@/components/RichTextEditor';
import SparkPanel from '@/components/SparkPanel';

interface ProfileData {
  photoUrl: string;
  personalInfo: { fullName: string; email: string; phone: string; location: string; summary: string };
  experience: Experience[];
  education: Education[];
  skills: string[];
}

const emptyProfile: ProfileData = {
  photoUrl: '',
  personalInfo: { fullName: '', email: '', phone: '', location: '', summary: '' },
  experience: [],
  education: [],
  skills: [],
};

const inputCls = 'w-full px-3.5 py-2.5 border border-line rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition';
const labelCls = 'font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted block mb-1.5';

type SectionKey = 'basics' | 'experience' | 'education' | 'skills';

export default function ProfilePage() {
  const router = useRouter();
  const user = usePortalUser();
  const [profile, setProfile] = useState<ProfileData>(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [openSection, setOpenSection] = useState<SectionKey | null>('basics');
  const [activeSection, setActiveSection] = useState<SectionKey>('basics');
  const [sparkCredits, setSparkCredits] = useState(user.aiCredits.remaining);

  useEffect(() => {
    const allowed = getEffectiveAccess(user).buildWithProfile;
    if (!allowed) { router.push('/account'); return; }
    fetch('/api/profile', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (data?.profile) {
          const { photoUrl, personalInfo, experience, education, skills } = data.profile;
          setProfile({ photoUrl, personalInfo, experience, education, skills });
        }
        setLoading(false);
      });
  }, [router, user]);

  const save = useCallback(async (updated: ProfileData) => {
    setSaving(true);
    await fetch('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    });
    setSaving(false);
    setSavedAt(Date.now());
  }, []);

  const update = (updates: Partial<ProfileData>) => setProfile((prev) => ({ ...prev, ...updates }));
  const handleBlurSave = () => save(profile);

  const addExperience = () => update({ experience: [...profile.experience, { company: '', position: '', startDate: '', endDate: '', current: false, bullets: [''] }] });
  const updateExperience = (idx: number, field: keyof Experience, value: string | boolean | string[]) => {
    const experience = [...profile.experience];
    experience[idx] = { ...experience[idx], [field]: value };
    update({ experience });
  };
  const removeExperience = (idx: number) => update({ experience: profile.experience.filter((_, i) => i !== idx) });

  const addEducation = () => update({ education: [...profile.education, { school: '', degree: '', field: '', startDate: '', endDate: '' }] });
  const updateEducation = (idx: number, field: keyof Education, value: string) => {
    const education = [...profile.education];
    education[idx] = { ...education[idx], [field]: value };
    update({ education });
  };
  const removeEducation = (idx: number) => update({ education: profile.education.filter((_, i) => i !== idx) });

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-accent" /></div>;
  }

  const isBasicsDone = !!profile.personalInfo.fullName.trim();
  const isExperienceDone = profile.experience.some((e) => e.company.trim() && e.position.trim());
  const isEducationDone = profile.education.some((e) => e.school.trim() && e.degree.trim());
  const isSkillsDone = profile.skills.some((s) => s.trim());

  const sections = [
  { key: 'basics' as SectionKey, label: 'Personal Info', icon: UserIcon, done: isBasicsDone },
    { key: 'experience' as SectionKey, label: 'Work Experience', icon: Briefcase, done: isExperienceDone },
    { key: 'education' as SectionKey, label: 'Education', icon: GraduationCap, done: isEducationDone },
    { key: 'skills' as SectionKey, label: 'Skills', icon: Sparkles, done: isSkillsDone },
  ];
  const completedCount = sections.filter((s) => s.done).length;
  const toggle = (key: SectionKey) => setOpenSection((prev) => (prev === key ? null : key));

  const basicsFields = (
    <>
      <div className="mb-5">
        <label className={labelCls}>PHOTO</label>
        <div className="flex items-center gap-4">
          {profile.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.photoUrl} alt="Profile" className="w-16 h-16 rounded-full object-cover border border-line" />
          ) : (
            <div className="w-16 h-16 rounded-full bg-cloud flex items-center justify-center text-muted">
              <UserIcon className="w-6 h-6" />
            </div>
          )}
          <div>
            <label className="inline-flex items-center gap-2 px-4 py-2 border border-line rounded-lg text-sm font-medium text-graphite hover:bg-cloud transition cursor-pointer">
              <Upload className="w-4 h-4" /> {profile.photoUrl ? 'Change photo' : 'Upload photo'}
              <input
                type="file" accept="image/*" className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  if (file.size > 2 * 1024 * 1024) { alert('Please choose an image under 2MB.'); return; }
                  const reader = new FileReader();
                  reader.onload = () => {
                    const dataUrl = reader.result as string;
                    update({ photoUrl: dataUrl });
                    save({ ...profile, photoUrl: dataUrl });
                  };
                  reader.readAsDataURL(file);
                }}
              />
            </label>
            <p className="text-xs text-muted mt-1.5">JPG or PNG, up to 2MB.</p>
          </div>
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div><label className={labelCls}>FULL NAME</label><input className={inputCls} value={profile.personalInfo.fullName} onBlur={handleBlurSave} onChange={(e) => update({ personalInfo: { ...profile.personalInfo, fullName: e.target.value } })} /></div>
        <div><label className={labelCls}>EMAIL</label><input className={inputCls} value={profile.personalInfo.email} onBlur={handleBlurSave} onChange={(e) => update({ personalInfo: { ...profile.personalInfo, email: e.target.value } })} /></div>
        <div><label className={labelCls}>PHONE</label><input className={inputCls} value={profile.personalInfo.phone} onBlur={handleBlurSave} onChange={(e) => update({ personalInfo: { ...profile.personalInfo, phone: e.target.value } })} /></div>
        <div><label className={labelCls}>LOCATION</label><input className={inputCls} value={profile.personalInfo.location} onBlur={handleBlurSave} onChange={(e) => update({ personalInfo: { ...profile.personalInfo, location: e.target.value } })} /></div>
      </div>
      <div className="mt-4">
        <label className={labelCls}>SUMMARY</label>
        <RichTextEditor
          value={profile.personalInfo.summary}
          onChange={(html) => update({ personalInfo: { ...profile.personalInfo, summary: html } })}
          onBlur={handleBlurSave}
          placeholder="A short professional summary…"
        />
        <SparkPanel
          text={profile.personalInfo.summary}
          field="profile_summary"
          creditsRemaining={sparkCredits}
          onCreditsChange={setSparkCredits}
          onAccept={(rewritten) => {
            const personalInfo = { ...profile.personalInfo, summary: rewritten };
            update({ personalInfo });
            save({ ...profile, personalInfo });
          }}
        />
      </div>
    </>
  );

  const experienceFields = (
    <>
      <div className="flex justify-end mb-3">
        <button onClick={addExperience} className="flex items-center gap-1.5 text-sm text-accent font-medium"><Plus className="w-4 h-4" /> Add</button>
      </div>
      <div className="space-y-5">
        {profile.experience.map((exp, idx) => (
          <div key={idx} className="border border-line rounded-xl p-5">
            <div className="flex justify-end mb-2">
              <button onClick={() => { removeExperience(idx); handleBlurSave(); }} className="text-muted hover:text-red-500 transition"><Trash2 className="w-4 h-4" /></button>
            </div>
            <div className="grid sm:grid-cols-2 gap-4 mb-4">
              <div><label className={labelCls}>COMPANY</label><input className={inputCls} value={exp.company} onBlur={handleBlurSave} onChange={(e) => updateExperience(idx, 'company', e.target.value)} /></div>
              <div><label className={labelCls}>POSITION</label><input className={inputCls} value={exp.position} onBlur={handleBlurSave} onChange={(e) => updateExperience(idx, 'position', e.target.value)} /></div>
              <div><label className={labelCls}>START DATE</label><input type="month" className={inputCls} value={exp.startDate} onBlur={handleBlurSave} onChange={(e) => updateExperience(idx, 'startDate', e.target.value)} /></div>
              <div><label className={labelCls}>END DATE</label><input type="month" className={inputCls} disabled={exp.current} value={exp.current ? '' : exp.endDate} onBlur={handleBlurSave} onChange={(e) => updateExperience(idx, 'endDate', e.target.value)} /></div>
            </div>
            <label className="flex items-center gap-2 text-sm text-muted mb-3">
              <input type="checkbox" checked={exp.current} onChange={(e) => { updateExperience(idx, 'current', e.target.checked); handleBlurSave(); }} /> I currently work here
            </label>
            <label className={labelCls}>KEY POINTS</label>
            <textarea rows={3} className={inputCls} value={exp.bullets.join('\n')} onBlur={handleBlurSave} onChange={(e) => updateExperience(idx, 'bullets', e.target.value.split('\n'))} placeholder="One achievement per line…" />
            <SparkPanel
              text={exp.bullets.join('\n')}
              field="profile_experience_bullets"
              isPlainText
              maxTokens={250}
              creditsRemaining={sparkCredits}
              onCreditsChange={setSparkCredits}
              onAccept={(rewritten) => {
                updateExperience(idx, 'bullets', rewritten.split('\n').map((b) => b.trim()).filter(Boolean));
                handleBlurSave();
              }}
            />
          </div>
        ))}
        {profile.experience.length === 0 && <p className="text-sm text-muted">No experience added yet — that&apos;s okay, add it whenever you&apos;re ready.</p>}
      </div>
    </>
  );

  const educationFields = (
    <>
      <div className="flex justify-end mb-3">
        <button onClick={addEducation} className="flex items-center gap-1.5 text-sm text-accent font-medium"><Plus className="w-4 h-4" /> Add</button>
      </div>
      <div className="space-y-5">
        {profile.education.map((edu, idx) => (
          <div key={idx} className="border border-line rounded-xl p-5">
            <div className="flex justify-end mb-2">
              <button onClick={() => { removeEducation(idx); handleBlurSave(); }} className="text-muted hover:text-red-500 transition"><Trash2 className="w-4 h-4" /></button>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div><label className={labelCls}>SCHOOL</label><input className={inputCls} value={edu.school} onBlur={handleBlurSave} onChange={(e) => updateEducation(idx, 'school', e.target.value)} /></div>
              <div><label className={labelCls}>DEGREE</label><input className={inputCls} value={edu.degree} onBlur={handleBlurSave} onChange={(e) => updateEducation(idx, 'degree', e.target.value)} /></div>
              <div><label className={labelCls}>FIELD OF STUDY</label><input className={inputCls} value={edu.field} onBlur={handleBlurSave} onChange={(e) => updateEducation(idx, 'field', e.target.value)} /></div>
              <div className="grid grid-cols-2 gap-2">
                <div><label className={labelCls}>START</label><input type="month" className={inputCls} value={edu.startDate} onBlur={handleBlurSave} onChange={(e) => updateEducation(idx, 'startDate', e.target.value)} /></div>
                <div><label className={labelCls}>END</label><input type="month" className={inputCls} value={edu.endDate} onBlur={handleBlurSave} onChange={(e) => updateEducation(idx, 'endDate', e.target.value)} /></div>
              </div>
            </div>
          </div>
        ))}
        {profile.education.length === 0 && <p className="text-sm text-muted">No education added yet — that&apos;s okay, add it whenever you&apos;re ready.</p>}
      </div>
    </>
  );

  const skillsFields = (
    <>
      <label className={labelCls}>COMMA-SEPARATED</label>
      <input className={inputCls} value={profile.skills.join(', ')} onBlur={handleBlurSave}
        onChange={(e) => update({ skills: e.target.value.split(',').map((s) => s.trim()) })} placeholder="React, TypeScript, Figma…" />
    </>
  );

  const fieldsBySection: Record<SectionKey, React.ReactNode> = {
    basics: basicsFields, experience: experienceFields, education: educationFields, skills: skillsFields,
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 lg:py-16">
      <div className="flex items-start justify-between mb-8">
        <div>
          <p className="font-[family-name:var(--font-data)] text-xs tracking-[0.2em] text-accent font-semibold mb-3">YOUR PROFILE</p>
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-graphite mb-1">Fill this out once</h1>
          <p className="text-muted text-sm">Nothing here is required — fill in what you have, skip what you don&apos;t, and come back any time.</p>
        </div>
        <span className="text-xs text-muted flex items-center gap-1.5 min-w-[70px] justify-end flex-shrink-0 pt-1">
          {saving ? <><Loader2 className="w-3 h-3 animate-spin" /> Saving…</> : savedAt ? <span className="flex items-center gap-1.5 text-accent"><Check className="w-3 h-3" /> Saved</span> : null}
        </span>
      </div>

      <div className="hidden lg:grid lg:grid-cols-[280px_1fr] gap-8">
        <div className="sticky top-8 self-start">
          <div className="border border-line rounded-2xl p-5 mb-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-graphite">{completedCount} of {sections.length} filled</p>
              <p className="text-xs text-muted">{Math.round((completedCount / sections.length) * 100)}%</p>
            </div>
            <div className="h-1.5 bg-cloud rounded-full overflow-hidden">
              <div className="h-full bg-accent rounded-full transition-all" style={{ width: `${(completedCount / sections.length) * 100}%` }} />
            </div>
          </div>
          <div className="space-y-1">
            {sections.map((s) => (
              <button
                key={s.key}
                onClick={() => setActiveSection(s.key)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-left transition ${activeSection === s.key ? 'bg-graphite text-white' : 'hover:bg-cloud text-graphite'}`}
              >
                <span className="flex items-center gap-2.5 text-sm font-medium">
                  <s.icon className="w-4 h-4" /> {s.label}
                </span>
                {s.done ? (
                  <Check className="w-4 h-4 text-accent" />
                ) : (
                  <Circle className={`w-3.5 h-3.5 ${activeSection === s.key ? 'text-white/40' : 'text-line'}`} />
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="border border-line rounded-2xl p-7">
          {fieldsBySection[activeSection]}
        </div>
      </div>

      <div className="lg:hidden">
        <div className="border border-line rounded-2xl p-5 mb-6">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-medium text-graphite">{completedCount} of {sections.length} sections filled in</p>
            <p className="text-xs text-muted">{Math.round((completedCount / sections.length) * 100)}%</p>
          </div>
          <div className="h-1.5 bg-cloud rounded-full overflow-hidden mb-4">
            <div className="h-full bg-accent rounded-full transition-all" style={{ width: `${(completedCount / sections.length) * 100}%` }} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {sections.map((s) => (
              <button key={s.key} onClick={() => setOpenSection(s.key)} className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg hover:bg-cloud transition text-left">
                {s.done ? <Check className="w-3.5 h-3.5 text-accent flex-shrink-0" /> : <Circle className="w-3.5 h-3.5 text-line flex-shrink-0" />}
                <span className={s.done ? 'text-graphite' : 'text-muted'}>{s.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {sections.map((s) => (
            <div key={s.key} className="border border-line rounded-2xl overflow-hidden">
              <button onClick={() => toggle(s.key)} className="w-full flex items-center justify-between p-5 hover:bg-cloud/50 transition">
                <div className="flex items-center gap-3">
                  <s.icon className="w-4 h-4 text-graphite" />
                  <span className="font-semibold text-graphite">{s.label}</span>
                  {s.done ? (
                    <span className="text-[11px] px-2 py-0.5 bg-accent/10 text-accent rounded-full font-medium">Complete</span>
                  ) : (
                    <span className="text-[11px] px-2 py-0.5 bg-cloud text-muted rounded-full font-medium">Not started</span>
                  )}
                </div>
                <ChevronDown className={`w-4 h-4 text-muted transition-transform ${openSection === s.key ? 'rotate-180' : ''}`} />
              </button>
              {openSection === s.key && (
                <div className="px-5 pb-5 border-t border-line pt-5">
                  {fieldsBySection[s.key]}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}