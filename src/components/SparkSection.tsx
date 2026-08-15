'use client';

import { Sparkles, ArrowRight } from 'lucide-react';

// Mirrors TestGenius's "Meet Geni" spotlight section — same idea (a
// dark, focused feature moment with a mock conversation) reskinned in
// ResumeGenius's own teal/graphite palette instead of Geni's purple.
//
// The conversation below is illustrative, same convention as the sample
// resume card in the hero — but scoped to what Spark Support (see
// src/components/SparkSupportWidget.tsx) actually does: answering
// questions about plans/templates/ATS, not literally rewriting a bullet
// point on request (that's a separate, Standard/Premium-gated tool inside
// the resume editor). Keeping the mock conversation about product
// questions rather than bullet-rewriting is what keeps this honest.
const MOCK_TURNS = [
  { role: 'assistant' as const, text: "Hi! I'm Spark. Ask me anything about ResumeGenius — plans, templates, or how ATS scoring works." },
  { role: 'user' as const, text: 'Which plan do I need for the Modern template?' },
  { role: 'assistant' as const, text: 'Modern is available on Standard and Premium — Free sticks to the Minimal template. Want the full comparison?' },
];

export default function SparkSection() {
  const openWidget = () => window.dispatchEvent(new Event('spark-widget:open'));

  return (
    <section className="relative overflow-hidden bg-graphite py-20 px-6">
      <div
        className="absolute inset-0 -z-0"
        style={{ background: 'radial-gradient(600px circle at 50% 0%, rgba(0,194,168,0.14), transparent 70%)' }}
        aria-hidden
      />

      <div className="relative max-w-2xl mx-auto text-center">
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 text-white text-xs font-semibold mb-6">
          <Sparkles className="w-3.5 h-3.5 text-accent" /> Powered by AI
        </span>

        <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-semibold text-white mb-4 tracking-tight">
          Meet <span className="italic text-accent">Spark</span> — your resume assistant
        </h2>
        <p className="text-white/60 leading-relaxed mb-10 max-w-lg mx-auto">
          Available on every page, Spark answers questions about ResumeGenius — plans, templates, ATS scoring — and can rewrite your summary or bullet points right in the editor on Standard and Premium.
        </p>

        <div className="text-left bg-white/[0.04] border border-white/10 rounded-2xl overflow-hidden backdrop-blur-sm">
          <div className="flex items-center gap-2.5 px-5 py-4 border-b border-white/10">
            <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center text-accent font-semibold text-xs shrink-0">
              S
            </div>
            <div>
              <p className="text-sm font-semibold text-white leading-tight">Spark</p>
              <p className="text-[11px] text-accent leading-tight flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-accent inline-block" /> Online
              </p>
            </div>
          </div>

          <div className="px-5 py-5 space-y-3">
            {MOCK_TURNS.map((t, i) => (
              <div key={i} className={`flex ${t.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
                    t.role === 'user'
                      ? 'bg-white text-graphite rounded-tr-sm'
                      : 'bg-white/[0.06] border border-white/10 text-white/85 rounded-tl-sm'
                  }`}
                >
                  {t.text}
                </div>
              </div>
            ))}
          </div>

          <div className="px-5 pb-5">
            <div className="px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-white/30">
              Ask Spark anything about your plan or resume…
            </div>
          </div>
        </div>

        <button
          onClick={openWidget}
          className="inline-flex items-center gap-2 mt-8 px-6 py-3.5 bg-accent text-white rounded-full font-medium hover:bg-accent/90 transition shadow-lg shadow-accent/20"
        >
          Chat with Spark <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
}
