'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Sparkles, ShieldCheck } from 'lucide-react';
import { SAMPLE_RESUME_FOR_PREVIEW } from '@/lib/templateStyle';

// Alternate homepage hero — shown when the admin's Homepage setting is
// set to "new" (src/app/admin/homepage). Two columns on large screens
// (text left, preview right, both top-aligned), stacked on mobile, with
// a cursor-follow "Get Started" tooltip over the preview.
//
// Entrance uses the plain CSS `animate-fade-up` keyframe (globals.css)
// with staggered `animationDelay`, not a GSAP timeline — a pure-CSS
// animation always resolves to its final (visible) state regardless of
// JS timing, so the CTA buttons can never get stuck invisible the way a
// `gsap.from()` step theoretically could if the ticker never ran.
//
// Every claim is real: the two stats reuse the same figures HeroSection
// already shows, "Check my ATS score" links to the actual ATS Score
// Checker (not a fabricated "upload to auto-fill" feature), and the
// preview reuses the real sample resume data — no invented review
// counts or star ratings.
const STATS = [
  { label: 'Resumes built', value: '250k+' },
  { label: 'Avg. ATS pass rate', value: '92%' },
];

const sampleExperience = SAMPLE_RESUME_FOR_PREVIEW.experience[0];
const ATS_SAMPLE_SCORE = 96;

export default function HeroSectionV2() {
  const [tip, setTip] = useState<{ x: number; y: number } | null>(null);

  // Cursor-follow "Get Started" tooltip over the preview — measured and
  // rendered against the same untransformed wrapper element, so it tracks
  // the cursor exactly (same lesson as the templates carousel's arrow).
  const onMockMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setTip({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-cloud to-white">
      <div
        className="absolute inset-0 opacity-40 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(to right, var(--color-line) 1px, transparent 1px), linear-gradient(to bottom, var(--color-line) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
          maskImage: 'radial-gradient(ellipse 70% 55% at 50% 0%, black 30%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 70% 55% at 50% 0%, black 30%, transparent 100%)',
        }}
        aria-hidden
      />

      <div className="relative max-w-[1440px] mx-auto px-6 py-16 lg:py-24 grid lg:grid-cols-2 gap-x-16 gap-y-14 items-start">
        {/* Left column — text, top-aligned with the preview */}
        <div>
          <h1 className="animate-fade-up font-[family-name:var(--font-display)] text-4xl lg:text-5xl font-bold leading-[1.15] tracking-tight mb-6 text-graphite">
            The easiest way to build a resume that gets read
          </h1>

          <p className="animate-fade-up text-muted text-lg leading-relaxed mb-8 max-w-md" style={{ animationDelay: '0.16s' }}>
            Try our free resume builder and create a job-ready resume today — start from scratch, or check how well an existing one already scores.
          </p>

          <div className="animate-fade-up flex flex-wrap items-center gap-4 mb-10" style={{ animationDelay: '0.24s' }}>
            <Link
              href="/register"
              className="inline-flex items-center gap-2 px-7 py-3.5 bg-accent text-white rounded-xl font-medium hover:bg-accent/90 transition shadow-lg shadow-accent/20"
            >
              Build My Resume Now <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/ats-score"
              className="inline-flex items-center px-7 py-3.5 border border-line rounded-xl font-medium text-graphite hover:border-graphite/30 hover:bg-cloud transition bg-white"
            >
              Check My Resume&apos;s ATS Score
            </Link>
          </div>

          <div className="animate-fade-up flex items-center gap-8" style={{ animationDelay: '0.32s' }}>
            {STATS.map((s) => (
              <div key={s.label} className="flex items-baseline gap-1.5">
                <span className="font-[family-name:var(--font-display)] font-semibold text-graphite">{s.value}</span>
                <span className="text-xs text-muted">{s.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right column — composite preview: browser chrome + real sample
            data, not a static screenshot, so it never drifts from what
            the product actually looks like. Layered depth (glow + ghost
            card behind) plus colorful floating badges, same visual
            language as the reference this variant was modeled on but in
            this site's own palette. Hover shows a cursor-follow "Get
            Started" tooltip; clicking anywhere on it starts signup, same
            destination as the primary CTA. */}
        <div className="animate-fade-up relative py-4" style={{ animationDelay: '0.2s' }}>
          <div
            className="absolute -inset-8 -z-10 bg-gradient-to-br from-accent/25 via-[#059669]/10 to-transparent blur-3xl rounded-[3rem]"
            aria-hidden
          />
          <div className="absolute inset-4 rotate-2 bg-white/70 border border-line rounded-2xl -z-[5]" aria-hidden />

          <Link
            href="/register"
            onMouseMove={onMockMove}
            onMouseLeave={() => setTip(null)}
            className="relative block bg-white rounded-2xl border border-line shadow-2xl shadow-graphite/20 overflow-hidden"
          >
            <div className="flex items-center gap-1.5 px-4 py-3 border-b border-line bg-cloud">
              <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
              <span className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
              <span className="w-2.5 h-2.5 rounded-full bg-green-400" />
              <span className="ml-3 text-[11px] text-muted font-[family-name:var(--font-data)] truncate">resumeginiues.netlify.app</span>
            </div>
            <div className="p-6 sm:p-8 text-left grid sm:grid-cols-2 gap-6">
              <div>
                <div className="flex items-center gap-3.5 mb-5">
                  <div className="w-11 h-11 rounded-full bg-accent/15 border border-accent/30 flex items-center justify-center text-accent font-semibold font-[family-name:var(--font-display)] shrink-0">
                    AR
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-graphite truncate">{SAMPLE_RESUME_FOR_PREVIEW.personalInfo.fullName}</p>
                    <p className="text-xs text-muted truncate">{sampleExperience.position}</p>
                  </div>
                </div>
                <p className="font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted mb-2">EXPERIENCE</p>
                <p className="text-sm font-semibold text-graphite">{sampleExperience.position}</p>
                <p className="text-xs text-muted mb-2">{sampleExperience.company}</p>
                <div className="h-2 rounded-full bg-cloud w-[85%] mb-1.5" />
                <div className="h-2 rounded-full bg-cloud w-[70%]" />
              </div>
              <div className="rounded-xl bg-cloud p-5">
                <p className="font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted mb-3">ATS SCORE</p>
                <p className="font-[family-name:var(--font-display)] text-4xl font-bold text-accent mb-1">{ATS_SAMPLE_SCORE}</p>
                <p className="text-xs text-muted mb-4">Excellent match</p>
                <div className="flex flex-wrap gap-1.5">
                  {SAMPLE_RESUME_FOR_PREVIEW.skills.map((skill) => (
                    <span key={skill} className="text-[11px] px-2.5 py-1 bg-white border border-line rounded-full text-graphite/80">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {tip && (
              <div
                className="hidden lg:flex absolute z-30 pointer-events-none items-center gap-1.5 px-3.5 py-2 rounded-full bg-accent text-white text-xs font-semibold shadow-xl whitespace-nowrap"
                style={{ left: tip.x + 16, top: tip.y - 14 }}
              >
                Get Started <ArrowRight className="w-3 h-3" />
              </div>
            )}
          </Link>

          {/* Colorful "sticker" badges — solid color, white icon, slight
              rotation + independent float timing, not plain white
              outlined chips, so they read as the eye-catching accents
              the reference layout uses. */}
          <div
            className="hidden sm:flex animate-float-slow absolute -top-6 -left-6 items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-graphite shadow-xl shadow-graphite/30 text-xs font-semibold text-white -rotate-6"
            style={{ animationDelay: '-0.6s' }}
          >
            <Sparkles className="w-4 h-4" /> Spark AI
          </div>
          <div
            className="hidden sm:flex animate-float-slow absolute -bottom-6 -right-5 items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-[#059669] shadow-xl shadow-[#059669]/30 text-xs font-semibold text-white rotate-3"
            style={{ animationDelay: '-1.8s' }}
          >
            <ShieldCheck className="w-4 h-4" /> ATS-Safe
          </div>
        </div>
      </div>
    </section>
  );
}
