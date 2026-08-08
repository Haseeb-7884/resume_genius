'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { FilePlus, Loader2, FileText, Trash2, Copy, UserRound, Check, Lock, Sparkles, Clock } from 'lucide-react';
import { getTemplateInfo } from '@/lib/templates';
import { getEffectiveAccess } from '@/lib/access';
import { usePortalUser } from '@/components/PortalContext';

interface ResumeSummary {
  _id: string;
  title: string;
  templateId: string;
  updatedAt: string;
}

// Rotates daily (deterministic by date, not random — avoids a hydration
// mismatch and still feels fresh across visits) rather than showing the
// same plan-upsell messaging as the main thing on this page every time.
const RESUME_TIPS = [
  'Quantify at least one bullet per role — numbers catch a recruiter\'s eye faster than adjectives.',
  'Keep your summary to 2–3 sentences. ATS systems weight keywords over prose.',
  'Mirror the exact wording of the job posting for your key skills — many ATS filters match literally.',
  'One page is still the safest bet unless you have 10+ years of experience.',
  'Lead bullets with active verbs — "led", "built", "cut" — not "responsible for".',
  'Save a tailored copy per application instead of reusing one resume everywhere.',
  'List your most recent, most relevant experience first — recruiters skim top to bottom.',
];

export default function DashboardPage() {
  const router = useRouter();
  const user = usePortalUser();
  const [resumes, setResumes] = useState<ResumeSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [creatingBlank, setCreatingBlank] = useState(false);
  const [creatingFromProfile, setCreatingFromProfile] = useState(false);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/resumes')
      .then((res) => res.json())
      .then((data) => {
        if (data?.resumes) setResumes(data.resumes);
        setLoading(false);
      });
  }, []);

  const canUseProfile = getEffectiveAccess(user).buildWithProfile;

  const lastEdited = resumes.length > 0
    ? resumes.reduce((latest, r) => (new Date(r.updatedAt) > new Date(latest) ? r.updatedAt : latest), resumes[0].updatedAt)
    : null;
  const tipOfTheDay = RESUME_TIPS[new Date().getDate() % RESUME_TIPS.length];

  const handleCreate = async () => {
    setCreatingBlank(true);
    const res = await fetch('/api/resumes', { method: 'POST', cache: 'no-store' });
    const data = await res.json();
    setCreatingBlank(false);
    if (data.resume) router.push(`/resume/${data.resume._id}`);
  };

  const handleBuildWithProfile = async () => {
    if (!canUseProfile) { router.push('/account'); return; }
    setCreatingFromProfile(true);
    const res = await fetch('/api/resumes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fromProfile: true }),
      cache: 'no-store',
    });
    const data = await res.json();
    setCreatingFromProfile(false);
    if (data.error) {
      router.push(data.code === 'PREMIUM_REQUIRED' ? '/account' : '/profile');
      return;
    }
    if (data.resume) router.push(`/resume/${data.resume._id}`);
  };

  const handleDuplicate = async (id: string) => {
    setDuplicatingId(id);
    const original = await fetch(`/api/resumes/${id}`).then((r) => r.json());
    if (original?.resume) {
      const { title, templateId, personalInfo, experience, education, skills } = original.resume;
      const res = await fetch('/api/resumes', { method: 'POST' });
      const created = await res.json();
      if (created?.resume) {
        await fetch(`/api/resumes/${created.resume._id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: `${title} (Copy)`, templateId, personalInfo, experience, education, skills }),
        });
        const refreshed = await fetch('/api/resumes').then((r) => r.json());
        if (refreshed?.resumes) setResumes(refreshed.resumes);
      }
    }
    setDuplicatingId(null);
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/resumes/${id}`, { method: 'DELETE' });
    setResumes((prev) => prev.filter((r) => r._id !== id));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-accent" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 lg:py-16">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-10">
        <div>
          <p className="font-[family-name:var(--font-data)] text-xs tracking-[0.2em] text-accent font-semibold mb-3">DASHBOARD</p>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold text-graphite mb-2">
            Welcome, {user.name.split(' ')[0]}
          </h1>
        </div>
        {resumes.length > 0 && (
          <div className="flex items-center gap-3">
            <button
              onClick={handleBuildWithProfile} disabled={creatingFromProfile}
              className="flex items-center gap-2 px-4 py-2.5 border border-line text-graphite rounded-xl font-medium hover:bg-cloud transition disabled:opacity-50"
            >
              {creatingFromProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : canUseProfile ? <UserRound className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              {canUseProfile ? 'Build with Profile' : 'Build with Profile (Premium)'}
            </button>
            <button
              onClick={handleCreate} disabled={creatingBlank}
              className="flex items-center gap-2 px-4 py-2.5 bg-graphite text-white rounded-xl font-medium hover:bg-accent transition disabled:opacity-50"
            >
              {creatingBlank ? <Loader2 className="w-4 h-4 animate-spin" /> : <FilePlus className="w-4 h-4" />} New Resume
            </button>
          </div>
        )}
      </div>

      <div className="grid sm:grid-cols-3 gap-4 mb-10">
        <div className="border border-line rounded-2xl p-5">
          <p className="font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted mb-1.5">RESUMES</p>
          <p className="font-[family-name:var(--font-display)] text-2xl font-semibold text-graphite">{resumes.length}</p>
        </div>
        <div className="border border-line rounded-2xl p-5">
          <p className="font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted mb-1.5 flex items-center gap-1.5">
            <Clock className="w-3 h-3" /> LAST EDITED
          </p>
          <p className="font-[family-name:var(--font-display)] text-2xl font-semibold text-graphite">
            {lastEdited ? new Date(lastEdited).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—'}
          </p>
        </div>
        <div className="border border-line rounded-2xl p-5 sm:col-span-1">
          <p className="font-[family-name:var(--font-data)] text-[11px] tracking-wider text-accent mb-1.5 flex items-center gap-1.5">
            <Sparkles className="w-3 h-3" /> TIP OF THE DAY
          </p>
          <p className="text-sm text-graphite leading-snug">{tipOfTheDay}</p>
        </div>
      </div>

      {resumes.length === 0 ? (
        <div className="grid sm:grid-cols-2 gap-5 max-w-3xl">
          <div className="border border-line rounded-2xl p-6 hover:shadow-lg hover:border-graphite/20 transition">
            <div className="w-10 h-10 rounded-xl bg-graphite/5 flex items-center justify-center mb-4">
              <FilePlus className="w-5 h-5 text-graphite" />
            </div>
            <h3 className="font-semibold text-graphite mb-1">Create Resume</h3>
            <p className="text-sm text-muted mb-4">Start from a blank page and fill in each section by hand.</p>
            <ul className="space-y-2 mb-5">
              <li className="flex items-start gap-2 text-sm text-graphite"><Check className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" /> Full manual control over every field</li>
              <li className="flex items-start gap-2 text-sm text-graphite"><Check className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" /> Good for a one-off, tailored resume</li>
              <li className="flex items-start gap-2 text-sm text-muted"><Lock className="w-4 h-4 flex-shrink-0 mt-0.5" /> Free plan: Minimal template, Word only</li>
            </ul>
            <button
              onClick={handleCreate} disabled={creatingBlank}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-line text-graphite rounded-xl font-medium hover:bg-cloud transition disabled:opacity-50"
            >
              {creatingBlank ? <Loader2 className="w-4 h-4 animate-spin" /> : <FilePlus className="w-4 h-4" />} Create Resume
            </button>
          </div>

          <div className="relative border-2 border-graphite rounded-2xl p-6 hover:shadow-lg transition">
            <span className="absolute -top-3 left-6 px-2.5 py-0.5 bg-graphite text-white text-[11px] font-semibold rounded-full">
              {canUseProfile ? 'Fastest' : 'Premium'}
            </span>
            <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center mb-4">
              <UserRound className="w-5 h-5 text-accent" />
            </div>
            <h3 className="font-semibold text-graphite mb-1">Build with Profile</h3>
            <p className="text-sm text-muted mb-4">Fill your info once, reuse it across every resume you make.</p>
            <ul className="space-y-2 mb-5">
              <li className="flex items-start gap-2 text-sm text-graphite"><Check className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" /> Auto-fills from your saved profile</li>
              <li className="flex items-start gap-2 text-sm text-graphite"><Check className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" /> Fastest way to start a new resume</li>
              <li className="flex items-start gap-2 text-sm text-muted"><Lock className="w-4 h-4 flex-shrink-0 mt-0.5" /> Premium-only feature</li>
            </ul>
            <button
              onClick={handleBuildWithProfile} disabled={creatingFromProfile}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-graphite text-white rounded-xl font-medium hover:bg-accent transition disabled:opacity-50"
            >
              {creatingFromProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : canUseProfile ? <UserRound className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              {canUseProfile ? 'Build with Profile' : 'Upgrade to unlock'}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {resumes.map((r) => {
            const template = getTemplateInfo(r.templateId);
            return (
              <div key={r._id} className="border border-line rounded-2xl p-5 hover:shadow-lg transition group">
                <Link href={`/resume/${r._id}`} className="block mb-4">
                  <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center mb-3">
                    <FileText className="w-5 h-5 text-accent" />
                  </div>
                  <h3 className="font-semibold text-graphite truncate">{r.title}</h3>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="text-[11px] px-2 py-0.5 bg-cloud text-muted rounded-full">{template.name}</span>
                    <p className="text-xs text-muted">
                      {new Date(r.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                </Link>
                <div className="flex items-center gap-3 opacity-0 group-hover:opacity-100 transition">
                  <button
                    onClick={() => handleDuplicate(r._id)}
                    disabled={duplicatingId === r._id}
                    className="flex items-center gap-1.5 text-xs text-muted hover:text-graphite transition disabled:opacity-50"
                  >
                    {duplicatingId === r._id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Copy className="w-3.5 h-3.5" />} Duplicate
                  </button>
                  <button
                    onClick={() => handleDelete(r._id)}
                    className="flex items-center gap-1.5 text-xs text-muted hover:text-red-500 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}