'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { gsap } from 'gsap';
import { ArrowRight } from 'lucide-react';
import { SAMPLE_RESUME_FOR_PREVIEW } from '@/lib/templateStyle';

interface StatDef {
  label: string;
  countTo: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  // Some stats ("< 10 min") aren't meaningfully "counted up" — rendered as
  // static text instead of animated.
  static?: string;
}

const STATS: StatDef[] = [
  { label: 'Resumes built', countTo: 250, suffix: 'k+' },
  { label: 'Avg. ATS pass rate', countTo: 92, suffix: '%' },
  { label: 'To first download', countTo: 0, static: '< 10 min' },
];

// Same canonical sample persona used in the template gallery and admin
// preview (src/lib/templateStyle.ts) — reusing it here instead of writing
// new placeholder copy keeps this card from drifting out of sync with what
// every other "here's a sample resume" surface on the site already shows.
const sampleExperience = SAMPLE_RESUME_FOR_PREVIEW.experience[0];
const ATS_SAMPLE_SCORE = 96;

// Second row is illustrative only (purely to show what a multi-role
// EXPERIENCE section looks like on the card) — not part of the canonical
// SAMPLE_RESUME_FOR_PREVIEW data used elsewhere on the site, so it's kept
// local here rather than risk it being mistaken for real shared content.
const priorRole = { position: 'Product Designer', company: 'Bright Labs', period: '2019–2022' };

// The hero is the one part of the homepage that gets a bespoke GSAP
// entrance (a staggered timeline + a numeric count-up) rather than the
// generic Reveal-on-scroll wrapper used everywhere else below the fold —
// it's what's visible on first paint, so "on scroll" wouldn't apply, and
// it's the one moment worth a more choreographed reveal.
export default function HeroSection() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !rootRef.current) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.from('[data-hero="badge"]', { opacity: 0, y: 12, duration: 0.5 })
        .from('[data-hero="line"]', { opacity: 0, y: 26, duration: 0.65, stagger: 0.12 }, '-=0.2')
        .from('[data-hero="sub"]', { opacity: 0, y: 16, duration: 0.5 }, '-=0.35')
        .from('[data-hero="cta"]', { opacity: 0, y: 12, duration: 0.45, stagger: 0.08 }, '-=0.25')
        .from('[data-hero="stat"]', { opacity: 0, y: 10, duration: 0.4, stagger: 0.08 }, '-=0.2')
        .from('[data-hero="glow"]', { opacity: 0, scale: 0.8, duration: 0.9 }, '-=0.6')
        .from('[data-hero="ghost-card"]', { opacity: 0, y: 24, rotate: 0, scale: 0.97, duration: 0.7 }, '-=0.7')
        .from('[data-hero="card"]', { opacity: 0, y: 24, scale: 0.97, duration: 0.75 }, '-=0.55')
        .from('[data-hero="card-row"]', { opacity: 0, x: 10, duration: 0.35, stagger: 0.08 }, '-=0.35')
        .from('[data-hero="ats-chip"]', { opacity: 0, scale: 0.8, duration: 0.4 }, '-=0.2')
        .add(() => {
          // Gentle continuous bob once the entrance settles — this is what
          // actually reads as "floating" rather than just a static drop
          // shadow. Independent, slightly offset loops on the card vs. the
          // chip so they don't move in lockstep like one rigid object.
          gsap.to('[data-hero="card"]', { y: '+=10', duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
          gsap.to('[data-hero="ats-chip"]', { y: '-=8', duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 0.3 });
          gsap.to('[data-hero="ghost-card"]', { y: '+=8', duration: 3.6, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 0.15 });
        });

      rootRef.current?.querySelectorAll<HTMLElement>('[data-count-to]').forEach((el) => {
        const to = parseFloat(el.dataset.countTo || '0');
        const decimals = el.dataset.decimals ? parseInt(el.dataset.decimals, 10) : 0;
        const prefix = el.dataset.prefix || '';
        const suffix = el.dataset.suffix || '';
        const obj = { val: 0 };
        gsap.to(obj, {
          val: to,
          duration: 1.3,
          delay: 1,
          ease: 'power2.out',
          onUpdate: () => { el.textContent = `${prefix}${obj.val.toFixed(decimals)}${suffix}`; },
        });
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={rootRef} className="max-w-6xl mx-auto px-6 pt-16 pb-20 grid lg:grid-cols-2 gap-14 items-center">
      <div>
        <span
          data-hero="badge"
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-accent/10 text-accent text-xs font-semibold font-[family-name:var(--font-data)] mb-6"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-accent" />
          Trusted by 250,000+ job seekers
        </span>

        <h1 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl font-semibold leading-[1.08] tracking-tight mb-5 text-graphite">
          <span data-hero="line" className="block">Build a resume that</span>
          <span data-hero="line" className="block">
            <span className="text-accent">beats ATS</span> in minutes.
          </span>
        </h1>

        <p data-hero="sub" className="text-muted text-lg leading-relaxed mb-8 max-w-md">
          ResumeGenius uses AI to tailor your resume for any job — score higher on ATS filters, get noticed by recruiters, and land more interviews.
        </p>

        <div className="flex flex-wrap items-center gap-4 mb-10">
          <Link
            data-hero="cta"
            href="/register"
            className="inline-flex items-center gap-2 px-6 py-3.5 bg-accent text-white rounded-xl font-medium hover:bg-accent/90 transition shadow-lg shadow-accent/20"
          >
            Build my resume — free <ArrowRight className="w-4 h-4" />
          </Link>
          <a
            data-hero="cta"
            href="#templates"
            className="inline-flex items-center px-6 py-3.5 border border-line rounded-xl font-medium text-graphite hover:border-graphite/30 hover:bg-cloud transition"
          >
            See templates →
          </a>
        </div>

        <div className="flex items-center gap-8">
          {STATS.map((s) => (
            <div key={s.label} data-hero="stat">
              <p className="font-[family-name:var(--font-display)] text-2xl font-semibold text-graphite">
                {s.static ? s.static : (
                  <span data-count-to={s.countTo} data-decimals={s.decimals ?? 0} data-prefix={s.prefix ?? ''} data-suffix={s.suffix ?? ''}>
                    0{s.suffix}
                  </span>
                )}
              </p>
              <p className="text-xs text-muted mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Signature: sample resume card with a floating ATS score chip —
          same sample persona (Alex Rivera) the template gallery uses.
          Depth comes from three layered pieces: a blurred color glow
          behind everything, a rotated "ghost" card peeking out from
          behind the main one, and the main card + chip itself — all three
          get a slow, independent bob once they've settled in (see the
          gsap.to loops above), which is what actually sells "floating"
          rather than a static drop shadow. */}
      <div className="relative py-6">
        <div
          data-hero="glow"
          className="absolute -inset-6 -z-10 bg-gradient-to-br from-accent/30 via-accent/10 to-transparent blur-3xl rounded-[3rem]"
          aria-hidden
        />

        <div
          data-hero="ghost-card"
          className="absolute inset-6 rotate-3 bg-white/70 border border-line rounded-2xl -z-[5]"
          aria-hidden
        />

        <div
          data-hero="ats-chip"
          className="absolute -top-2 right-6 z-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-line shadow-xl shadow-accent/20 text-xs font-semibold text-graphite font-[family-name:var(--font-data)]"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-accent" />
          ATS Score: {ATS_SAMPLE_SCORE}/100
        </div>

        <div data-hero="card" className="relative bg-white rounded-2xl border border-line shadow-2xl shadow-graphite/20 overflow-hidden p-8">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-14 h-14 rounded-full bg-accent/15 border border-accent/30 flex items-center justify-center text-accent font-semibold text-lg font-[family-name:var(--font-display)] shrink-0">
              AR
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-lg text-graphite truncate">{SAMPLE_RESUME_FOR_PREVIEW.personalInfo.fullName}</p>
              <p className="text-sm text-muted truncate">{sampleExperience.position}</p>
            </div>
            <span className="shrink-0 text-[11px] font-semibold px-2 py-1 rounded-full bg-accent/10 text-accent font-[family-name:var(--font-data)]">
              ATS {ATS_SAMPLE_SCORE}
            </span>
          </div>

          <div className="h-px bg-line mb-6" />

          <p className="font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted mb-3">EXPERIENCE</p>
          <div data-hero="card-row" className="flex items-start justify-between mb-2">
            <div>
              <p className="text-sm font-semibold text-graphite">{sampleExperience.position}</p>
              <p className="text-xs text-muted">{sampleExperience.company}</p>
            </div>
            <span className="text-[11px] text-muted shrink-0 font-[family-name:var(--font-data)]">
              {sampleExperience.startDate}–{sampleExperience.current ? 'Present' : sampleExperience.endDate}
            </span>
          </div>
          <div data-hero="card-row" className="h-2 rounded-full bg-cloud w-[85%] mb-4" />

          <div data-hero="card-row" className="flex items-start justify-between mb-2">
            <div>
              <p className="text-sm font-semibold text-graphite">{priorRole.position}</p>
              <p className="text-xs text-muted">{priorRole.company}</p>
            </div>
            <span className="text-[11px] text-muted shrink-0 font-[family-name:var(--font-data)]">{priorRole.period}</span>
          </div>
          <div data-hero="card-row" className="h-2 rounded-full bg-cloud w-[65%] mb-6" />

          <p className="font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted mb-3">SKILLS</p>
          <div data-hero="card-row" className="flex flex-wrap gap-1.5">
            {SAMPLE_RESUME_FOR_PREVIEW.skills.map((skill) => (
              <span key={skill} className="text-[11.5px] px-2.5 py-1 bg-cloud border border-line rounded-full text-graphite/80">
                {skill}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
