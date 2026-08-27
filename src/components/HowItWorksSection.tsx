'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  UserRound, LayoutTemplate, Download, ArrowRight,
  AlignLeft, Briefcase, GraduationCap, Sparkles,
  AlignJustify, Award, PanelLeft, FileText, File,
} from 'lucide-react';
import TemplatePreviewThumbnail from '@/components/TemplatePreviewThumbnail';
import { GALLERY_RESUME } from '@/components/TemplateGallery';
import { DEFAULT_TEMPLATE_CONFIGS, TemplateStyleConfig, TemplateSlot } from '@/lib/templateStyle';

// Points mirror the actual data model (src/lib/resumeTypes.ts) and the
// real 3 templates / 2 export formats — nothing here is a feature the
// product doesn't have.
const STEPS = [
  {
    n: '01', icon: UserRound, title: 'Fill in your details', color: '#00C2A8',
    body: 'Add your experience, education, and skills — or let Spark draft a summary for you in seconds.',
    pointsLabel: 'Key resume sections',
    points: [
      { icon: UserRound, label: 'Contact' },
      { icon: AlignLeft, label: 'Summary' },
      { icon: Briefcase, label: 'Experience' },
      { icon: GraduationCap, label: 'Education' },
      { icon: Sparkles, label: 'Skills' },
    ],
    linkHref: '/register', linkLabel: 'Start building',
  },
  {
    n: '02', icon: LayoutTemplate, title: 'Choose a template', color: '#4338CA',
    body: 'Pick from Minimal, Executive, or Modern — every layout is built to pass ATS parsing.',
    pointsLabel: 'Template styles',
    points: [
      { icon: AlignJustify, label: 'Minimal' },
      { icon: Award, label: 'Executive' },
      { icon: PanelLeft, label: 'Modern' },
    ],
    linkHref: '#templates', linkLabel: 'Browse all templates',
  },
  {
    n: '03', icon: Download, title: 'Export, ATS-ready', color: '#111827',
    body: 'Download as PDF or Word — your resume is ready to send.',
    pointsLabel: 'File formats',
    points: [
      { icon: FileText, label: 'Word (every plan)' },
      { icon: File, label: 'PDF (Premium)' },
    ],
    linkHref: '#pricing', linkLabel: 'See export options',
  },
];

// Same full, multi-role dataset the Templates gallery uses (not the
// sparser sitewide sample) — a thumbnail cropped from a 1-job, 4-skill
// resume reads as "half filled out"; this one reads as a complete CV at
// any crop size.
function MiniThumb({ style, w, h }: { style: TemplateStyleConfig; w: number; h: number }) {
  return (
    <div className="overflow-hidden bg-white" style={{ width: w, height: h }}>
      <TemplatePreviewThumbnail data={{ ...GALLERY_RESUME, _id: 'preview', title: 'Preview', templateId: style.slot }} style={style} />
    </div>
  );
}

const accent = (slot: TemplateSlot, color: string): TemplateStyleConfig => ({ ...DEFAULT_TEMPLATE_CONFIGS[slot], accentColor: color });

// `compact` shrinks every visual for the mobile stacked layout — same
// content, less vertical real estate, since mobile has no sticky panel
// to justify the desktop-sized panel height.
function StepVisual({ step, compact }: { step: number; compact?: boolean }) {
  if (step === 0) {
    return (
      <div className={`w-full bg-white rounded-2xl border border-line shadow-2xl shadow-graphite/10 ${compact ? 'max-w-xs p-5 space-y-2.5' : 'max-w-md p-7 space-y-4'}`}>
        <div className="flex gap-2.5">
          <div className={`flex-1 rounded-lg bg-cloud border border-line px-3.5 flex items-center text-sm text-muted ${compact ? 'h-9' : 'h-11'}`}>Alex</div>
          <div className={`flex-1 rounded-lg bg-cloud border border-line px-3.5 flex items-center text-sm text-muted ${compact ? 'h-9' : 'h-11'}`}>Rivera</div>
        </div>
        <div className={`rounded-lg bg-cloud border border-line px-3.5 flex items-center text-sm text-muted ${compact ? 'h-9' : 'h-11'}`}>Senior Product Designer</div>
        {!compact && <div className="h-11 rounded-lg bg-cloud border border-line px-3.5 flex items-center text-sm text-muted">Austin, TX</div>}
        <div className="rounded-lg bg-accent/5 border border-accent/20 px-3.5 py-3 text-[13px] text-graphite/70 leading-relaxed flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse shrink-0" />
          Spark: drafting your summary…
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['Figma', 'Design Systems', 'Prototyping'].map((s) => (
            <span key={s} className="text-[11px] px-2.5 py-1 bg-cloud border border-line rounded-full text-graphite/70">{s}</span>
          ))}
        </div>
        <div className="h-2 rounded-full bg-cloud overflow-hidden"><div className="h-full w-2/3 bg-accent rounded-full" /></div>
      </div>
    );
  }
  if (step === 1) {
    // Mini coverflow — a big, legible "selected" template in front with
    // the other two peeking out behind it, same visual language as the
    // real Templates carousel, just scaled down.
    const side = compact ? { w: 82, h: 106 } : { w: 112, h: 146 };
    const center = compact ? { w: 148, h: 190 } : { w: 200, h: 258 };
    return (
      <div className="relative flex items-center justify-center" style={{ width: compact ? 250 : 340, height: compact ? 220 : 300 }}>
        <div className="absolute left-0 rounded-xl overflow-hidden bg-white border border-line shadow-lg -rotate-6 opacity-70">
          <MiniThumb style={accent('minimal', '#00C2A8')} w={side.w} h={side.h} />
        </div>
        <div className="absolute right-0 rounded-xl overflow-hidden bg-white border border-line shadow-lg rotate-6 opacity-70">
          <MiniThumb style={accent('modern', '#065F46')} w={side.w} h={side.h} />
        </div>
        <div className="relative z-10 rounded-2xl overflow-hidden bg-white border-2 border-[#4338CA] shadow-2xl shadow-[#4338CA]/20">
          <MiniThumb style={accent('executive', '#4338CA')} w={center.w} h={center.h} />
          <p className="text-xs font-semibold text-center py-2 bg-[#4338CA]/10 text-[#4338CA]">Executive</p>
        </div>
      </div>
    );
  }
  const cardW = compact ? 176 : 224;
  const cardH = compact ? 227 : 288;
  return (
    <div className="relative">
      <div className="rounded-xl overflow-hidden bg-white border border-line shadow-xl rotate-2" style={{ width: cardW }}>
        <MiniThumb style={accent('executive', '#00C2A8')} w={cardW} h={cardH} />
      </div>
      <div className={`absolute bg-white rounded-2xl border border-line shadow-2xl shadow-graphite/15 ${compact ? '-bottom-5 -right-6 w-44 p-4' : '-bottom-8 -right-12 w-56 p-5'}`}>
        <p className="text-sm font-semibold text-graphite mb-3">Download</p>
        {['PDF', 'Word'].map((f, i) => (
          <div key={f} className={`flex items-center justify-between px-3.5 rounded-lg mb-2 text-xs ${compact ? 'py-2' : 'py-2.5'} ${i === 0 ? 'bg-graphite/5 border border-graphite/20' : 'border border-line'}`}>
            <span className="text-graphite">{f}</span>
            {i === 0 && <div className="w-3.5 h-3.5 rounded-full bg-graphite" />}
          </div>
        ))}
        <div className="mt-2 h-10 rounded-lg bg-graphite text-white text-xs flex items-center justify-center font-medium">Download</div>
      </div>
    </div>
  );
}

function PointsBox({ s }: { s: (typeof STEPS)[number] }) {
  return (
    <div className="rounded-xl border border-line bg-white p-4 mb-5 max-w-sm">
      <p className="text-xs font-semibold text-graphite mb-2.5">{s.pointsLabel}</p>
      <div className="flex flex-wrap gap-2">
        {s.points.map((p) => (
          <span key={p.label} className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-full border border-line text-graphite/80">
            <p.icon className="w-3.5 h-3.5" style={{ color: s.color }} /> {p.label}
          </span>
        ))}
      </div>
    </div>
  );
}

// Scroll-linked "how it works": on desktop the left visual stays sticky
// while the right column's steps scroll past — an IntersectionObserver
// watching a thin band at viewport center swaps the active step as each
// one crosses it. On mobile there's no room for sticky, so it's just a
// stacked image → text → image → text sequence per step.
export default function HowItWorksSection() {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            const idx = refs.current.findIndex((el) => el === e.target);
            if (idx !== -1) setActive(idx);
          }
        });
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: 0 }
    );
    refs.current.forEach((el) => el && obs.observe(el));
    return () => obs.disconnect();
  }, []);

  return (
    <section id="how-it-works" className="max-w-[1320px] mx-auto px-6 py-24 border-b border-line">
      <p className="font-[family-name:var(--font-data)] text-xs tracking-[0.2em] text-accent font-semibold mb-3">HOW IT WORKS</p>
      <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-semibold mb-16 text-graphite tracking-tight">
        Three steps to your next interview
      </h2>

      <div className="hidden md:grid grid-cols-2 gap-20">
        <div className="sticky top-24 h-[540px] relative flex items-center justify-center rounded-[2rem] border border-line bg-cloud/50 overflow-hidden">
          <div
            className="absolute -top-16 -right-16 w-72 h-72 rounded-full blur-3xl opacity-25 transition-colors duration-500 pointer-events-none"
            style={{ backgroundColor: STEPS[active].color }}
            aria-hidden
          />
          <div
            className="absolute -bottom-16 -left-16 w-72 h-72 rounded-full blur-3xl opacity-15 transition-colors duration-500 pointer-events-none"
            style={{ backgroundColor: STEPS[active].color }}
            aria-hidden
          />
          <AnimatePresence mode="wait">
            <motion.div key={active} initial={{ opacity: 0, y: 20, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -20, scale: 0.97 }} transition={{ duration: 0.4, ease: 'easeOut' }} className="relative z-10">
              <StepVisual step={active} />
            </motion.div>
          </AnimatePresence>
        </div>

        <div>
          {STEPS.map((s, i) => (
            <div key={s.n} ref={(el) => { refs.current[i] = el; }} className="min-h-[540px] flex flex-col justify-center">
              <div
                className="w-14 h-14 rounded-full border-2 flex items-center justify-center mb-6 transition-all duration-300"
                style={{
                  borderColor: `${s.color}4d`,
                  backgroundColor: active === i ? s.color : `${s.color}0d`,
                }}
              >
                <s.icon className="w-6 h-6 transition-colors duration-300" style={{ color: active === i ? '#fff' : s.color }} />
              </div>
              <span className="font-[family-name:var(--font-data)] text-sm font-semibold mb-2" style={{ color: s.color }}>{s.n}</span>
              <h3 className="font-[family-name:var(--font-display)] text-3xl font-semibold text-graphite mb-4 tracking-tight">{s.title}</h3>
              <p className="text-muted text-lg leading-relaxed max-w-sm mb-5">{s.body}</p>
              <PointsBox s={s} />
              <a href={s.linkHref} className="inline-flex items-center gap-1.5 text-sm font-semibold hover:gap-2.5 transition-all" style={{ color: s.color }}>
                {s.linkLabel} <ArrowRight className="w-3.5 h-3.5" />
              </a>
              {i === STEPS.length - 1 && (
                <div className="flex flex-wrap items-center gap-4 mt-8">
                  <Link href="/register" className="inline-flex items-center gap-2 px-6 py-3.5 bg-accent text-white rounded-xl font-medium hover:bg-accent/90 transition shadow-lg shadow-accent/20">
                    Build my resume — free <ArrowRight className="w-4 h-4" />
                  </Link>
                  <a href="#templates" className="inline-flex items-center px-6 py-3.5 border border-line rounded-xl font-medium text-graphite hover:border-graphite/30 hover:bg-cloud transition">
                    See templates →
                  </a>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="md:hidden space-y-14">
        {STEPS.map((s, i) => (
          <div key={s.n}>
            <div className="relative rounded-[2rem] mb-6 py-6 flex items-center justify-center overflow-hidden border border-line bg-cloud/50">
              <div className="absolute -top-10 -right-10 w-52 h-52 rounded-full blur-3xl opacity-25 pointer-events-none" style={{ backgroundColor: s.color }} aria-hidden />
              <div className="relative z-10">
                <StepVisual step={i} compact />
              </div>
            </div>
            <div className="w-12 h-12 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: s.color }}>
              <s.icon className="w-5 h-5 text-white" />
            </div>
            <span className="font-[family-name:var(--font-data)] text-sm font-semibold" style={{ color: s.color }}>{s.n}</span>
            <h3 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-graphite mt-1 mb-2">{s.title}</h3>
            <p className="text-muted leading-relaxed mb-4">{s.body}</p>
            <PointsBox s={s} />
            <a href={s.linkHref} className="inline-flex items-center gap-1.5 text-sm font-semibold" style={{ color: s.color }}>
              {s.linkLabel} <ArrowRight className="w-3.5 h-3.5" />
            </a>
            {i === STEPS.length - 1 && (
              <div className="flex flex-wrap items-center gap-3 mt-6">
                <Link href="/register" className="inline-flex items-center gap-2 px-5 py-3 bg-accent text-white rounded-xl font-medium hover:bg-accent/90 transition shadow-lg shadow-accent/20 text-sm">
                  Build my resume — free <ArrowRight className="w-4 h-4" />
                </Link>
                <a href="#templates" className="inline-flex items-center px-5 py-3 border border-line rounded-xl font-medium text-graphite hover:border-graphite/30 hover:bg-cloud transition text-sm">
                  See templates →
                </a>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
