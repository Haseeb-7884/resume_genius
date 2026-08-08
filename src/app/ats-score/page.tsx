'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft, Gauge, Upload, Loader2, Sparkles, Lock, Check, AlertCircle,
  RotateCcw, Copy, ArrowRight,
} from 'lucide-react';

const FIELD_OPTIONS = [
  { value: 'software-engineering', label: 'Software Engineering' },
  { value: 'data-analytics', label: 'Data & Analytics' },
  { value: 'design', label: 'Design (Product / UX / Graphic)' },
  { value: 'marketing', label: 'Marketing' },
  { value: 'sales', label: 'Sales & Business Development' },
  { value: 'finance', label: 'Finance & Accounting' },
  { value: 'customer-support', label: 'Customer Support' },
  { value: 'hr', label: 'Human Resources' },
  { value: 'operations', label: 'Operations & Supply Chain' },
  { value: 'other', label: 'Other / General' },
];

interface AtsBreakdown {
  contactInfo: number;
  sections: number;
  quantifiedAchievements: number;
  actionVerbs: number;
  fieldKeywordMatch: number;
  length: number;
}

interface AtsResult {
  score: number;
  field: string;
  fieldLabel: string;
  insights: string[];
  lockedCount: number;
  unlocked: boolean;
  aiUnavailable: boolean;
  breakdown: AtsBreakdown | null;
  matchedKeywords: string[] | null;
  missingKeywords: string[] | null;
}

const BREAKDOWN_META: { key: keyof AtsBreakdown; label: string; max: number }[] = [
  { key: 'contactInfo', label: 'Contact info', max: 15 },
  { key: 'sections', label: 'Core sections', max: 25 },
  { key: 'quantifiedAchievements', label: 'Quantified results', max: 15 },
  { key: 'actionVerbs', label: 'Strong action verbs', max: 15 },
  { key: 'fieldKeywordMatch', label: 'Field keyword match', max: 20 },
  { key: 'length', label: 'Length', max: 10 },
];

function scoreColor(score: number) {
  if (score >= 75) return { text: 'text-accent', ring: '#00C2A8', bg: 'bg-accent/10' };
  if (score >= 50) return { text: 'text-amber-500', ring: '#F0B429', bg: 'bg-amber-50' };
  return { text: 'text-red-500', ring: '#EF4444', bg: 'bg-red-50' };
}

export default function AtsScorePage() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [field, setField] = useState('software-engineering');
  const [file, setFile] = useState<File | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AtsResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [correctSection, setCorrectSection] = useState('');
  const [correcting, setCorrecting] = useState(false);
  const [correctError, setCorrectError] = useState<string | null>(null);
  const [corrected, setCorrected] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => setLoggedIn(Boolean(data?.user)))
      .catch(() => setLoggedIn(false))
      .finally(() => setCheckingAuth(false));
  }, []);

  const handleAnalyze = async () => {
    if (!file) { setError('Choose a .docx resume first.'); return; }
    setAnalyzing(true);
    setError(null);
    setResult(null);
    setCorrected(null);
    setCorrectSection('');

    const formData = new FormData();
    formData.append('file', file);
    formData.append('field', field);

    try {
      const res = await fetch('/api/ats-score/analyze', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Something went wrong analyzing this file.'); return; }
      setResult(data);
    } catch {
      setError('Something went wrong reaching the server — try again.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    setFile(null);
    setError(null);
    setCorrected(null);
    setCorrectSection('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAutoCorrect = async () => {
    if (!correctSection.trim()) return;
    setCorrecting(true);
    setCorrectError(null);
    setCorrected(null);
    try {
      const res = await fetch('/api/ats-score/auto-correct', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ section: correctSection }),
      });
      const data = await res.json();
      if (!res.ok) { setCorrectError(data.error || 'Could not generate a suggestion.'); return; }
      setCorrected(data.rewritten);
    } catch {
      setCorrectError('Something went wrong reaching Spark — try again.');
    } finally {
      setCorrecting(false);
    }
  };

  const colors = result ? scoreColor(result.score) : null;
  const upgradeHref = !loggedIn ? `/register?next=${encodeURIComponent('/ats-score')}` : '/checkout?plan=premium';

  return (
    <div className="min-h-screen bg-cloud">
      <header className="sticky top-0 z-40 border-b border-line bg-white/80 backdrop-blur-md">
        <nav className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-1.5 text-sm text-muted hover:text-graphite transition">
            <ArrowLeft className="w-4 h-4" /> ResumeGenius
          </Link>
          {!checkingAuth && (
            loggedIn
              ? <Link href="/dashboard" className="px-4 py-2 text-sm rounded-lg bg-graphite text-white font-medium hover:bg-graphite/90 transition">Dashboard</Link>
              : <div className="flex items-center gap-2">
                  <Link href="/login" className="px-4 py-2 text-sm text-graphite/70 hover:text-graphite transition">Log in</Link>
                  <Link href="/register" className="px-4 py-2 text-sm rounded-lg bg-graphite text-white font-medium hover:bg-graphite/90 transition">Get started</Link>
                </div>
          )}
        </nav>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-12 lg:py-16">
        <div className="flex items-center gap-2 mb-3">
          <Gauge className="w-4 h-4 text-accent" />
          <p className="font-[family-name:var(--font-data)] text-xs tracking-[0.2em] text-accent font-semibold">FREE TOOL</p>
        </div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold text-graphite mb-2">ATS Resume Score</h1>
        <p className="text-muted mb-10 max-w-xl">
          Upload your resume and pick the field you're targeting — Spark compares it against what that field looks for and scores how well it'll survive an ATS scan.
        </p>

        {!result && (
          <div className="bg-white border border-line rounded-2xl p-6">
            <label className="font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted block mb-1.5">TARGET FIELD</label>
            <select
              value={field}
              onChange={(e) => setField(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition mb-6"
            >
              {FIELD_OPTIONS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>

            <label className="font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted block mb-1.5">YOUR RESUME</label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".docx"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="hidden"
              id="ats-file-input"
            />
            <label
              htmlFor="ats-file-input"
              className="flex items-center justify-center gap-2 px-4 py-4 border border-dashed border-line rounded-xl text-sm text-muted hover:bg-cloud hover:text-graphite transition cursor-pointer mb-1"
            >
              <Upload className="w-4 h-4" /> {file ? file.name : 'Upload a .docx resume'}
            </label>
            <p className="text-[11px] text-muted mb-6">.docx only, under 2MB. Your file is analyzed on the server and not stored.</p>

            {error && (
              <div className="flex items-start gap-1.5 mb-4 text-sm text-red-500">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
              </div>
            )}

            <button
              onClick={handleAnalyze}
              disabled={analyzing || !file}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-graphite text-white rounded-xl font-medium hover:bg-accent transition disabled:opacity-50"
            >
              {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {analyzing ? 'Analyzing…' : 'Analyze my resume'}
            </button>
          </div>
        )}

        {result && colors && (
          <div className="space-y-5">
            <div className="bg-white border border-line rounded-2xl p-6 flex items-center gap-6">
              <div className={`w-24 h-24 rounded-full ${colors.bg} flex flex-col items-center justify-center shrink-0`}>
                <span className={`font-[family-name:var(--font-display)] text-3xl font-semibold ${colors.text}`}>{result.score}</span>
                <span className="text-[10px] text-muted">/ 100</span>
              </div>
              <div>
                <p className="text-sm text-muted mb-1">ATS Score for</p>
                <p className="font-semibold text-graphite">{result.fieldLabel}</p>
                {result.aiUnavailable && (
                  <p className="text-[11px] text-muted mt-1.5">Spark's extra insight isn't available right now — showing rule-based findings only.</p>
                )}
              </div>
            </div>

            {result.breakdown && (
              <div className="bg-white border border-line rounded-2xl p-6">
                <p className="font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted mb-4">SCORE BREAKDOWN</p>
                <div className="space-y-3">
                  {BREAKDOWN_META.map((b) => (
                    <div key={b.key}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-graphite">{b.label}</span>
                        <span className="text-muted">{result.breakdown![b.key]}/{b.max}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-cloud overflow-hidden">
                        <div className="h-full bg-accent rounded-full" style={{ width: `${(result.breakdown![b.key] / b.max) * 100}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-white border border-line rounded-2xl p-6">
              <p className="font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted mb-4 flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-accent" /> INSIGHTS
              </p>
              <ul className="space-y-3">
                {result.insights.map((insight, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-graphite leading-relaxed">
                    <Check className="w-4 h-4 text-accent shrink-0 mt-0.5" /> {insight}
                  </li>
                ))}
              </ul>

              {result.lockedCount > 0 && (
                <div className="mt-5 rounded-xl border border-line bg-cloud p-4">
                  <div className="space-y-2 mb-3 opacity-40 select-none">
                    {Array.from({ length: Math.min(3, result.lockedCount) }).map((_, i) => (
                      <div key={i} className="h-3 rounded bg-graphite/20" style={{ width: `${85 - i * 12}%` }} />
                    ))}
                  </div>
                  <div className="flex items-center gap-2 mb-2">
                    <Lock className="w-3.5 h-3.5 text-muted" />
                    <p className="text-sm font-medium text-graphite">
                      {result.lockedCount} more insight{result.lockedCount === 1 ? '' : 's'} + auto-correct locked
                    </p>
                  </div>
                  <p className="text-xs text-muted mb-3">
                    {loggedIn ? 'Upgrade to Premium to see your full breakdown and get Spark to help fix it.' : 'Create a free account and upgrade to Premium to see your full breakdown and get Spark to help fix it.'}
                  </p>
                  <Link
                    href={upgradeHref}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-graphite text-white rounded-lg text-sm font-medium hover:bg-accent transition"
                  >
                    {loggedIn ? 'Upgrade to Premium' : 'Create a free account'} <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>

            {result.unlocked && result.matchedKeywords && (
              <div className="bg-white border border-line rounded-2xl p-6">
                <p className="font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted mb-3">KEYWORDS</p>
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {result.matchedKeywords.map((kw) => (
                    <span key={kw} className="text-[11px] px-2 py-1 rounded-full bg-accent/10 text-accent font-medium">{kw}</span>
                  ))}
                </div>
                {result.missingKeywords && result.missingKeywords.length > 0 && (
                  <>
                    <p className="text-xs text-muted mb-2">Consider adding, if genuinely true of your background:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {result.missingKeywords.map((kw) => (
                        <span key={kw} className="text-[11px] px-2 py-1 rounded-full bg-cloud text-muted border border-line">{kw}</span>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {result.unlocked && (
              <div className="bg-white border border-line rounded-2xl p-6">
                <p className="font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted mb-1.5 flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 text-accent" /> AUTO-CORRECT
                </p>
                <p className="text-xs text-muted mb-3">Paste a weak bullet or summary line from your resume — Spark suggests a stronger, ATS-friendly rewrite.</p>
                <textarea
                  value={correctSection}
                  onChange={(e) => setCorrectSection(e.target.value)}
                  rows={3}
                  maxLength={600}
                  placeholder="e.g. Was responsible for managing the marketing team and helped with campaigns."
                  className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition mb-3 resize-none"
                />
                <button
                  onClick={handleAutoCorrect}
                  disabled={correcting || !correctSection.trim()}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 bg-graphite text-white rounded-xl text-sm font-medium hover:bg-accent transition disabled:opacity-50 mb-3"
                >
                  {correcting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  {correcting ? 'Improving…' : 'Improve with Spark'}
                </button>
                {correctError && (
                  <div className="flex items-start gap-1.5 text-sm text-red-500 mb-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {correctError}
                  </div>
                )}
                {corrected && (
                  <div className="rounded-xl bg-cloud border border-line p-4">
                    <p className="text-sm text-graphite leading-relaxed mb-3">{corrected}</p>
                    <button
                      onClick={() => navigator.clipboard.writeText(corrected)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:text-accent/80 transition"
                    >
                      <Copy className="w-3.5 h-3.5" /> Copy
                    </button>
                  </div>
                )}
              </div>
            )}

            <button
              onClick={handleReset}
              className="flex items-center gap-1.5 px-4 py-2.5 border border-line rounded-xl text-sm font-medium text-muted hover:text-graphite hover:bg-white transition"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Analyze another resume
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
