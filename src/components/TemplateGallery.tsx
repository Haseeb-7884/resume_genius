'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import TemplatePreviewThumbnail from '@/components/TemplatePreviewThumbnail';
import { DEFAULT_TEMPLATE_CONFIGS, TemplateStyleConfig, TemplateSlot } from '@/lib/templateStyle';
import { ResumeData } from '@/lib/resumeTypes';

// Fuller than the sitewide SAMPLE_RESUME_FOR_PREVIEW on purpose — this
// gallery is meant to show what a genuinely complete resume looks like on
// each layout, not a sparse placeholder, so the thumbnail actually reads
// as "a real CV" instead of mostly whitespace once shrunk down.
export const GALLERY_RESUME: Omit<ResumeData, '_id' | 'title' | 'templateId'> = {
  personalInfo: {
    fullName: 'Alex Rivera',
    email: 'alex.rivera@email.com',
    phone: '(555) 012-3456',
    location: 'Austin, TX',
    summary: 'Product designer with 6+ years leading end-to-end design for high-growth SaaS teams. Known for shipping ATS-friendly, conversion-focused interfaces and mentoring design teams through fast-scaling roadmaps.',
  },
  experience: [
    { company: 'Northwind Studio', position: 'Senior Product Designer', startDate: '2022-01', endDate: '', current: true, bullets: ['Led redesign that increased signup conversion by 18%', 'Mentored 3 junior designers and built the team\'s design system', 'Partnered with PM and eng leads to ship 4 major releases/year'] },
    { company: 'Bright Labs', position: 'Product Designer', startDate: '2019-06', endDate: '2021-12', current: false, bullets: ['Owned onboarding flow redesign, cutting drop-off by 24%', 'Ran 40+ user interviews to inform the 2021 roadmap'] },
    { company: 'Fieldstone Co.', position: 'UX Designer', startDate: '2017-08', endDate: '2019-05', current: false, bullets: ['Designed core dashboard used by 50,000+ weekly active users'] },
  ],
  education: [
    { school: 'State University', degree: 'B.A.', field: 'Design', startDate: '2013-09', endDate: '2017-05' },
    { school: 'Design Institute', degree: 'Certificate', field: 'UX Research', startDate: '2018-01', endDate: '2018-06' },
  ],
  skills: ['Figma', 'Design Systems', 'User Research', 'Prototyping', 'A/B Testing', 'Product Strategy', 'Accessibility', 'Team Leadership'],
};

interface CardDef {
  slot: TemplateSlot;
  label: string;
  style: Partial<TemplateStyleConfig>;
  badgeLabel: string;
  badgeClass: string;
}

// 3 real ATS-safe layouts, 3 genuinely distinct presets each — each preset
// varies font pairing + accent color + section order (and, for Modern,
// which side the sidebar sits on) so no two feel like a recolor of each
// other, while every axis here is one the template renderer already
// supports (see src/lib/templateStyle.ts) — no new, unvetted layout code,
// so ATS-safe structure is guaranteed to stay identical to the 3 base
// layouts already in production.
const CARDS: CardDef[] = [
  { slot: 'minimal', label: 'Minimal — Classic', style: { fontFamily: 'inter', accentColor: '#00C2A8', sectionOrder: ['summary', 'experience', 'education', 'skills'] }, badgeLabel: 'Free', badgeClass: 'bg-graphite/5 text-muted' },
  { slot: 'minimal', label: 'Minimal — Editorial', style: { fontFamily: 'georgia', accentColor: '#1E3A8A', sectionOrder: ['summary', 'experience', 'skills', 'education'] }, badgeLabel: 'Free', badgeClass: 'bg-graphite/5 text-muted' },
  { slot: 'minimal', label: 'Minimal — Bold', style: { fontFamily: 'helvetica', accentColor: '#111827', sectionOrder: ['experience', 'summary', 'skills', 'education'] }, badgeLabel: 'Free', badgeClass: 'bg-graphite/5 text-muted' },

  { slot: 'executive', label: 'Executive — Classic', style: { fontFamily: 'georgia', accentColor: '#00C2A8', sectionOrder: ['summary', 'experience', 'education', 'skills'] }, badgeLabel: 'Standard', badgeClass: 'bg-accent/10 text-accent' },
  { slot: 'executive', label: 'Executive — Prestige', style: { fontFamily: 'times', accentColor: '#7C2D12', sectionOrder: ['experience', 'summary', 'education', 'skills'] }, badgeLabel: 'Standard', badgeClass: 'bg-accent/10 text-accent' },
  { slot: 'executive', label: 'Executive — Academic', style: { fontFamily: 'garamond', accentColor: '#334155', sectionOrder: ['summary', 'education', 'experience', 'skills'] }, badgeLabel: 'Standard', badgeClass: 'bg-accent/10 text-accent' },

  { slot: 'modern', label: 'Modern — Classic', style: { fontFamily: 'inter', accentColor: '#00C2A8', sidebarPosition: 'left', sectionOrder: ['summary', 'experience', 'education', 'skills'] }, badgeLabel: 'Standard', badgeClass: 'bg-accent/10 text-accent' },
  { slot: 'modern', label: 'Modern — Indigo Flip', style: { fontFamily: 'inter', accentColor: '#4338CA', sidebarPosition: 'right', sectionOrder: ['experience', 'summary', 'education', 'skills'] }, badgeLabel: 'Standard', badgeClass: 'bg-accent/10 text-accent' },
  { slot: 'modern', label: 'Modern — Forest', style: { fontFamily: 'helvetica', accentColor: '#065F46', sidebarPosition: 'left', sectionOrder: ['summary', 'experience', 'education', 'skills'] }, badgeLabel: 'Standard', badgeClass: 'bg-accent/10 text-accent' },
];

const OPACITY = [1, 0.88, 0.58, 0.3];
const SCALE = [1, 0.86, 0.74, 0.62];

// Magnifier lens over the center card — a small circular window that
// shows a zoomed-in copy of the thumbnail at the cursor position (like a
// loupe), not a color highlight.
const LENS_SIZE = 150;
const LENS_ZOOM = 2.3;

// Desktop sizing — unchanged from before the zoom experiment (that only
// ever needed to touch mobile). Legibility here comes from card width,
// since the thumbnail's scale is literally width/816 — a wider card is
// a bigger font, no separate zoom multiplier needed.
const BREAKPOINTS = [
  { min: 1536, cardW: 480, cardH: 460, containerH: 640, gap: 340 },
  { min: 1280, cardW: 420, cardH: 400, containerH: 580, gap: 300 },
  { min: 1024, cardW: 380, cardH: 360, containerH: 520, gap: 270 },
  { min: 0, cardW: 320, cardH: 300, containerH: 460, gap: 230 },
];

function getDims(width: number) {
  return BREAKPOINTS.find((b) => width >= b.min) || BREAKPOINTS[BREAKPOINTS.length - 1];
}

function Thumb({ card, configs, height }: { card: CardDef; configs: Record<string, TemplateStyleConfig>; height: number }) {
  const base = configs[card.slot] || DEFAULT_TEMPLATE_CONFIGS[card.slot];
  const style: TemplateStyleConfig = { ...base, ...card.style };
  return (
    <div className="overflow-hidden bg-cloud" style={{ height }}>
      <TemplatePreviewThumbnail data={{ ...GALLERY_RESUME, _id: 'preview', title: 'Preview', templateId: card.slot }} style={style} />
    </div>
  );
}

export default function TemplateGallery() {
  const [configs, setConfigs] = useState<Record<string, TemplateStyleConfig>>(DEFAULT_TEMPLATE_CONFIGS);
  const [center, setCenter] = useState(0);
  const [hoverArrow, setHoverArrow] = useState<{ x: number; y: number; dir: 'left' | 'right' } | null>(null);
  const [lens, setLens] = useState<{ x: number; y: number } | null>(null);
  const [dims, setDims] = useState(BREAKPOINTS[BREAKPOINTS.length - 1]);
  const containerRef = useRef<HTMLDivElement>(null);
  const [mobileCenter, setMobileCenter] = useState(0);
  const mobileScrollRef = useRef<HTMLDivElement>(null);
  const mobileCardRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    fetch('/api/templates/config')
      .then((res) => res.json())
      .then((data) => { if (data?.configs) setConfigs(data.configs); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const update = () => setDims(getDims(window.innerWidth));
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  // Whichever mobile card is centered in the swipe row becomes the "main"
  // one — same treatment (accent border, CTA) the desktop coverflow gives
  // its center card — so there's always a clear focal card on small
  // screens too, not a flat row of identical thumbnails.
  useEffect(() => {
    const root = mobileScrollRef.current;
    if (!root) return;
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            const idx = mobileCardRefs.current.findIndex((el) => el === e.target);
            if (idx !== -1) setMobileCenter(idx);
          }
        });
      },
      { root, rootMargin: '0px -35% 0px -35%', threshold: 0.6 }
    );
    mobileCardRefs.current.forEach((el) => el && obs.observe(el));
    return () => obs.disconnect();
  }, []);

  const go = (i: number) => setCenter(((i % CARDS.length) + CARDS.length) % CARDS.length);

  // Measures against the outer, untransformed carousel container (not the
  // individual scaled card) so the tracked x/y and the arrow's rendered
  // position live in the same coordinate space — otherwise a scaled
  // neighbor card's local box doesn't match its visual (post-transform)
  // box and the arrow drifts away from the actual cursor.
  const onMove = (dir: 'left' | 'right') => (e: React.MouseEvent) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setHoverArrow({ x: e.clientX - rect.left, y: e.clientY - rect.top, dir });
  };

  // Magnifier tracking on the center card's thumbnail — measured against
  // the thumbnail itself (not scaled, dist 0) so lens.x/y line up 1:1
  // with the zoomed clone's own coordinate space below.
  const onLensMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setLens({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <div>
      {/* Desktop coverflow — sized to the widened parent section in
          page.tsx (max-w-[1600px]); no viewport-breakout hack here since
          that was the source of the horizontal body scrollbar. */}
      <div className="hidden md:block relative w-full" style={{ height: dims.containerH }}>
        <div ref={containerRef} className="relative w-full h-full flex items-center justify-center">
          {CARDS.map((card, i) => {
            let d = i - center;
            if (d > CARDS.length / 2) d -= CARDS.length;
            if (d < -CARDS.length / 2) d += CARDS.length;
            const dist = Math.min(Math.abs(d), 3);
            if (dist === 3 && Math.abs(d) > 3) return null;
            const isCenter = d === 0;
            const isNeighbor = Math.abs(d) === 1;
            return (
              <div
                key={i}
                onMouseMove={isNeighbor ? onMove(d < 0 ? 'left' : 'right') : undefined}
                onMouseLeave={() => setHoverArrow(null)}
                onClick={() => !isCenter && go(i)}
                className={`absolute top-1/2 left-1/2 transition-all duration-500 ease-out ${isCenter ? '' : 'cursor-pointer'}`}
                style={{
                  width: dims.cardW,
                  transform: `translate(-50%,-50%) translateX(${d * dims.gap}px) scale(${SCALE[dist]})`,
                  opacity: OPACITY[dist],
                  zIndex: 10 - dist,
                  filter: isCenter ? 'none' : 'saturate(0.7)',
                }}
              >
                <div className={`relative rounded-2xl border bg-white overflow-hidden ${isCenter ? 'border-accent shadow-2xl shadow-graphite/20' : 'border-line shadow-md'}`}>
                  {isCenter ? (
                    <div className="relative" onMouseMove={onLensMove} onMouseLeave={() => setLens(null)}>
                      <Thumb card={card} configs={configs} height={dims.cardH} />
                      {lens && (
                        <div
                          className="absolute rounded-full border-2 border-white shadow-2xl shadow-graphite/30 overflow-hidden pointer-events-none z-20"
                          style={{ width: LENS_SIZE, height: LENS_SIZE, left: lens.x - LENS_SIZE / 2, top: lens.y - LENS_SIZE / 2 }}
                        >
                          <div
                            style={{
                              position: 'absolute',
                              width: dims.cardW,
                              height: dims.cardH,
                              left: LENS_SIZE / 2 - lens.x * LENS_ZOOM,
                              top: LENS_SIZE / 2 - lens.y * LENS_ZOOM,
                              transform: `scale(${LENS_ZOOM})`,
                              transformOrigin: '0 0',
                            }}
                          >
                            <Thumb card={card} configs={configs} height={dims.cardH} />
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <Thumb card={card} configs={configs} height={dims.cardH} />
                  )}
                  {isCenter && (
                    <div className="p-4 border-t border-line">
                      <div className="flex items-center justify-between mb-3">
                        <span className="font-semibold text-graphite text-sm">{card.label}</span>
                        <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${card.badgeClass}`}>{card.badgeLabel}</span>
                      </div>
                      <Link href="/register" className="block w-full py-2 rounded-lg bg-accent text-white text-sm font-medium text-center hover:bg-accent/90 transition">
                        Use This Template
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Single global cursor-follow arrow, rendered in the same
              untransformed coordinate space used to measure it above. */}
          {hoverArrow && (
            <div
              className="absolute w-9 h-9 rounded-full bg-white shadow-lg border border-line flex items-center justify-center pointer-events-none z-20"
              style={{ left: hoverArrow.x - 18, top: hoverArrow.y - 18 }}
            >
              {hoverArrow.dir === 'left' ? <ChevronLeft className="w-4 h-4 text-black" /> : <ChevronRight className="w-4 h-4 text-black" />}
            </div>
          )}
        </div>
        <div className="flex items-center justify-center gap-4 mt-2">
          <button onClick={() => go(center - 1)} aria-label="Previous template" className="w-8 h-8 rounded-full border border-line flex items-center justify-center hover:bg-cloud transition">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs text-muted font-[family-name:var(--font-data)]">{center + 1} / {CARDS.length}</span>
          <button onClick={() => go(center + 1)} aria-label="Next template" className="w-8 h-8 rounded-full border border-line flex items-center justify-center hover:bg-cloud transition">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mobile — native swipe, no cursor-follow (no hover on touch).
          Wider card than before (90% vs 78%) — the thumbnail's scale is
          literally width/816, so a wider card is a bigger, more legible
          font, with no separate zoom transform to go wrong. Whichever
          card is centered gets the same "main" treatment (accent border
          + CTA) the desktop center card gets. */}
      <div ref={mobileScrollRef} className="md:hidden flex gap-4 overflow-x-auto snap-x snap-mandatory pb-2 -mx-6 px-6">
        {CARDS.map((card, i) => {
          const isMain = i === mobileCenter;
          return (
            <div
              key={i}
              ref={(el) => { mobileCardRefs.current[i] = el; }}
              className={`snap-center shrink-0 w-[90%] rounded-2xl border bg-white overflow-hidden transition-colors duration-300 ${isMain ? 'border-accent shadow-xl shadow-graphite/15' : 'border-line'}`}
            >
              <Thumb card={card} configs={configs} height={400} />
              <div className="p-4 border-t border-line">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-semibold text-graphite text-sm">{card.label}</span>
                  <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${card.badgeClass}`}>{card.badgeLabel}</span>
                </div>
                {isMain && (
                  <Link href="/register" className="block w-full py-2 rounded-lg bg-accent text-white text-sm font-medium text-center hover:bg-accent/90 transition">
                    Use This Template
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
