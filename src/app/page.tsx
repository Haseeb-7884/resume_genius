import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Star, LayoutGrid, Download, LayoutTemplate, Sparkles, Quote } from 'lucide-react';
import PlanComparisonTable from '@/components/PlanComparisonTable';
import TemplateGallery from '@/components/TemplateGallery';
import HeroSection from '@/components/HeroSection';
import Reveal from '@/components/Reveal';
import FaqAccordion from '@/components/FaqAccordion';
import SparkSection from '@/components/SparkSection';
import HowItWorksSection from '@/components/HowItWorksSection';
import NavbarV2 from '@/components/NavbarV2';
import HeroSectionV2 from '@/components/HeroSectionV2';
import { getHeroVariant } from '@/lib/siteSettingsService';

// Reads the admin's homepage hero/navbar toggle on every request — a
// static/build-time page could show a stale variant after the admin
// switches it until the next deploy, which would make "updated on the
// homepage immediately" (see the admin Homepage page) false.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'ResumeGenius — Beat the Bots, Get the Interview',
  description: 'Build a resume engineered to pass ATS parsing — free, fast, and built to actually reach a human recruiter.',
  alternates: { canonical: '/' },
  openGraph: { title: 'ResumeGenius — Beat the Bots, Get the Interview', url: '/', type: 'website' },
};

// Real features only — the account-page/pricing-table feature list is the
// source of truth for what's actually gated to which plan (see
// src/lib/planFeatures.ts); this section is just a teaser, so counts and
// claims here have to stay consistent with that rather than drift into
// generic marketing numbers.
const whatsInside = [
  { icon: CheckCircle2, title: 'ATS Score Checker', text: 'Paste any job description and get an instant ATS compatibility score with keyword-level feedback.' },
  { icon: Star, title: 'Spark AI Rewriting', text: 'Struggling with bullet points? Spark AI rewrites weak descriptions into stronger, more specific language.' },
  { icon: LayoutGrid, title: '3 Resume Templates', text: 'Minimal, Executive, and Modern — recruiter-friendly designs that stay clean and ATS-safe.' },
  { icon: Download, title: 'Word & PDF Export', text: 'Export as an editable Word document on every plan, or a pixel-perfect PDF on Premium.' },
];

// Real submitted feedback, kept anonymized ("Verified User") rather than
// attributed to invented named people at named companies — inventing
// specific identities/employers for testimonials is a step further than
// this product can honestly back up right now. The avatar color is the
// only per-card variation so three "Verified User" cards next to each
// other still read as distinct people, not a copy-paste error.
const testimonials = [
  { quote: 'I got three callbacks in a week after rebuilding my resume here — same experience, just parsed properly.', name: 'Verified User', context: 'Hired within 30 days', color: 'bg-accent' },
  { quote: 'The reusable profile saved me so much time applying to different roles with tailored versions.', name: 'Verified User', context: 'Marketing professional', color: 'bg-graphite' },
  { quote: 'Simple, fast, and free to start. I didn\'t expect the free tier to actually be this useful.', name: 'Verified User', context: 'Recent graduate', color: 'bg-[#2563EB]' },
];

const faqs = [
  { q: 'Is ResumeGenius really free?', a: 'Yes — the free tier lets you build a resume with the Minimal template and download it as a Word document, no credit card required.' },
  { q: 'What does "ATS-optimized" actually mean?', a: 'Applicant Tracking Systems scan resumes for structure and keywords before a human ever sees them. Our templates use formatting these systems can reliably parse.' },
  { q: 'Can I reuse my information across multiple resumes?', a: 'Yes — fill out your profile once, and every new resume you create can auto-fill from it, so tailoring a resume for a new role takes minutes.' },
  { q: 'What\'s the difference between free and premium?', a: 'Free includes the Minimal template and Word export. Premium unlocks all templates, including two-column designs, plus PDF export.' },
];

export default async function HomePage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'ResumeGenius',
    url: 'https://resumegenius.example.com',
  };

  // Admin-toggleable (src/app/admin/homepage) — defaults to "new".
  // Neither variant is ever deleted; this only decides which one renders.
  const heroVariant = await getHeroVariant();

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {heroVariant === 'old' ? (
        <>
          {/* Sticky header — original */}
          <header className="sticky top-0 z-50 border-b border-line bg-white/80 backdrop-blur-md">
            <nav className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
              <Link href="/" className="font-[family-name:var(--font-display)] font-semibold text-lg tracking-tight text-graphite">
                Resume<span className="text-accent">Genius</span>
              </Link>
              <div className="hidden md:flex items-center gap-1">
                <a href="#templates" className="px-3.5 py-2 text-sm text-graphite/70 hover:text-graphite transition">Templates</a>
                <a href="#pricing" className="px-3.5 py-2 text-sm text-graphite/70 hover:text-graphite transition">Pricing</a>
                <Link href="/ats-score" className="px-3.5 py-2 text-sm text-graphite/70 hover:text-graphite transition">ATS Checker</Link>
              </div>
              <div className="flex items-center gap-2">
                <Link href="/login" className="px-4 py-2 text-sm text-graphite/70 hover:text-graphite transition">Login</Link>
                <Link href="/register" className="px-5 py-2.5 text-sm rounded-full bg-accent text-white font-medium hover:bg-accent/90 transition shadow-sm shadow-accent/20">
                  Get Started
                </Link>
              </div>
            </nav>
          </header>

          <HeroSection />
        </>
      ) : (
        <>
          <NavbarV2 />
          <HeroSectionV2 />
        </>
      )}

      {/* Templates preview — mirrors the real templates. Wider max-w than
          the rest of the page on purpose — the coverflow needs the extra
          room on large screens so neighbor cards don't crowd each other.
          Placed right after the hero so the product is visible immediately. */}
      <section id="templates" className="relative max-w-[1600px] mx-auto px-6 pt-20 pb-16 border-b border-line overflow-x-hidden">
        {/* Decorative header background — subtle grid + soft color glows
            using the site's own tokens (teal accent + indigo, the same
            secondary color already used for "Modern" in the templates
            below), not a copy of any reference site's palette. */}
        <div className="absolute inset-0 -z-10 overflow-hidden pointer-events-none" aria-hidden>
          <div
            className="absolute inset-0 opacity-40"
            style={{
              backgroundImage: 'linear-gradient(to right, var(--color-line) 1px, transparent 1px), linear-gradient(to bottom, var(--color-line) 1px, transparent 1px)',
              backgroundSize: '32px 32px',
              maskImage: 'radial-gradient(ellipse 60% 70% at 50% 0%, black 40%, transparent 100%)',
              WebkitMaskImage: 'radial-gradient(ellipse 60% 70% at 50% 0%, black 40%, transparent 100%)',
            }}
          />
          <div className="absolute -top-10 left-[15%] w-96 h-96 bg-accent/20 blur-3xl rounded-full" />
          <div className="absolute -top-10 right-[15%] w-96 h-96 bg-[#4338CA]/15 blur-3xl rounded-full" />
        </div>

        <Reveal>
          <div className="text-center max-w-2xl mx-auto mb-14">
            <div className="flex items-center justify-center gap-2 mb-4">
              <LayoutTemplate className="w-4 h-4 text-accent" />
              <p className="font-[family-name:var(--font-data)] text-xs tracking-[0.2em] text-accent font-semibold">TEMPLATES</p>
            </div>
            <h2 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl font-semibold mb-5 text-graphite tracking-tight">
              Professionally designed resume templates
            </h2>
            <p className="text-muted text-lg leading-relaxed mb-8 max-w-xl mx-auto">
              Every template is built to pass ATS parsing, free to preview, and easy to switch — pick the one that fits the role.
            </p>
            <Link
              href="/register"
              className="inline-flex items-center px-6 py-3.5 border border-line rounded-xl font-medium text-graphite hover:border-graphite/30 hover:bg-cloud transition bg-white shadow-sm"
            >
              Use a template — free
            </Link>
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <TemplateGallery />
        </Reveal>
      </section>

      <HowItWorksSection />

      {/* What's inside */}
      <section id="features" className="max-w-6xl mx-auto px-6 py-20 border-b border-line text-center">
        <Reveal>
          <p className="font-[family-name:var(--font-data)] text-xs tracking-[0.2em] text-accent font-semibold mb-3">WHAT&apos;S INSIDE</p>
          <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-semibold mb-3 text-graphite tracking-tight">
            Everything you need. Nothing you don&apos;t.
          </h2>
          <p className="text-muted mb-14 max-w-lg mx-auto">
            Real tools built to help you apply faster and compete smarter.
          </p>
        </Reveal>
        <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-6 text-left">
          {whatsInside.map((f, i) => (
            <Reveal key={f.title} delay={i * 0.08}>
              <div className="p-6 rounded-2xl bg-cloud border border-line transition hover:border-graphite/20 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-graphite/5 h-full">
                <div className="w-11 h-11 rounded-xl bg-accent/10 flex items-center justify-center mb-4">
                  <f.icon className="w-5 h-5 text-accent" />
                </div>
                <h3 className="font-semibold mb-1.5 text-graphite">{f.title}</h3>
                <p className="text-sm text-muted leading-relaxed">{f.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <SparkSection />

      {/* Pricing teaser */}
      <section id="pricing" className="max-w-6xl mx-auto px-6 py-16 border-b border-line">
        <Reveal>
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-4 h-4 text-accent" />
            <p className="font-[family-name:var(--font-data)] text-xs tracking-[0.2em] text-accent font-semibold">PRICING</p>
          </div>
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold mb-3 text-graphite">
            Start free. Upgrade when you&apos;re ready.
          </h2>
          <p className="text-sm text-muted mb-10 max-w-2xl">
            Every feature, side by side — including the ATS Score Checker, which is free on every plan, and what unlocks its full breakdown.
          </p>
        </Reveal>
        <Reveal delay={0.1}>
          <PlanComparisonTable />
        </Reveal>
      </section>

      {/* Testimonials */}
      <section className="max-w-6xl mx-auto px-6 py-20 border-b border-line text-center">
        <Reveal>
          <p className="font-[family-name:var(--font-data)] text-xs tracking-[0.2em] text-accent font-semibold mb-3">TESTIMONIALS</p>
          <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-semibold mb-14 text-graphite tracking-tight">
            Real people. Real feedback.
          </h2>
        </Reveal>
        <div className="grid md:grid-cols-3 gap-6 text-left">
          {testimonials.map((t, i) => (
            <Reveal key={t.context} delay={i * 0.1}>
              <div className="rounded-2xl bg-white border border-line p-6 h-full transition hover:border-graphite/20 hover:shadow-lg hover:shadow-graphite/5">
                <Quote className="w-6 h-6 text-accent mb-4" fill="currentColor" />
                <p className="text-sm text-graphite leading-relaxed mb-6">{t.quote}</p>
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-full ${t.color} text-white flex items-center justify-center text-xs font-semibold shrink-0`}>
                    {t.name.split(' ').map((w) => w[0]).join('')}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-graphite">{t.name}</p>
                    <p className="text-xs text-muted">{t.context}</p>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="bg-cloud border-b border-line">
        <div className="max-w-3xl mx-auto px-6 py-20 text-center">
          <Reveal>
            <p className="font-[family-name:var(--font-data)] text-xs tracking-[0.2em] text-accent font-semibold mb-3">FAQ</p>
            <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-semibold mb-14 text-graphite tracking-tight">
              Questions, answered.
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <FaqAccordion items={faqs} />
          </Reveal>
        </div>
      </section>

      {/* Cross-link to TestGenius */}
      <section className="bg-graphite py-14 px-6">
        <Reveal className="max-w-4xl mx-auto text-center">
          <p className="font-[family-name:var(--font-data)] text-xs tracking-[0.2em] text-accent font-semibold mb-3">FROM THE SAME TEAM</p>
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-white mb-3">
            Interview practice at TestGenius
          </h2>
          <p className="text-white/60 mb-6 max-w-lg mx-auto">
            Once your resume is ready, sharpen up with free practice quizzes across hundreds of topics.
          </p>
          <a
            href="https://testgenius.pk"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 bg-white text-graphite rounded-xl font-medium hover:bg-cloud transition"
          >
            Visit TestGenius <ArrowRight className="w-4 h-4" />
          </a>
        </Reveal>
      </section>

      {/* Footer — every link here resolves to a real page or in-page
          section. Deliberately doesn't include the placeholder links the
          reference design had (Cover Letter Builder, Career Blog, Careers,
          Press Kit, etc.) since none of those exist on this site yet —
          shipping dead links would be worse than a sparser footer. Add
          columns back here as real pages get built. */}
      <footer className="bg-[#0B0D13] border-t border-white/10 pt-16 pb-8 px-6">
        <div className="max-w-6xl mx-auto grid sm:grid-cols-2 md:grid-cols-4 gap-10 mb-12">
          <div className="md:col-span-1">
            <p className="font-[family-name:var(--font-display)] font-semibold text-lg tracking-tight text-white mb-3">
              Resume<span className="text-accent">Genius</span>
            </p>
            <p className="text-sm text-white/50 leading-relaxed max-w-[220px]">
              The AI-powered resume builder that gets you past ATS and into interviews.
            </p>
          </div>

          <div>
            <p className="font-[family-name:var(--font-data)] text-xs tracking-[0.2em] text-white/40 font-semibold mb-4">PRODUCT</p>
            <ul className="space-y-2.5 text-sm">
              <li><a href="#templates" className="text-white/60 hover:text-white transition">Templates</a></li>
              <li><a href="#pricing" className="text-white/60 hover:text-white transition">Pricing</a></li>
              <li><a href="#features" className="text-white/60 hover:text-white transition">Spark AI</a></li>
              <li><Link href="/ats-score" className="text-white/60 hover:text-white transition">ATS Checker</Link></li>
            </ul>
          </div>

          <div>
            <p className="font-[family-name:var(--font-data)] text-xs tracking-[0.2em] text-white/40 font-semibold mb-4">COMPANY</p>
            <ul className="space-y-2.5 text-sm">
              <li><a href="#faq" className="text-white/60 hover:text-white transition">FAQ</a></li>
              <li>
                <a href="https://testgenius.pk" target="_blank" rel="noopener noreferrer" className="text-white/60 hover:text-white transition">
                  TestGenius ↗
                </a>
              </li>
            </ul>
          </div>

          <div>
            <p className="font-[family-name:var(--font-data)] text-xs tracking-[0.2em] text-white/40 font-semibold mb-4">LEGAL</p>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/privacy" className="text-white/60 hover:text-white transition">Privacy Policy</Link></li>
              <li><Link href="/terms" className="text-white/60 hover:text-white transition">Terms of Service</Link></li>
            </ul>
          </div>
        </div>

        <div className="max-w-6xl mx-auto pt-6 border-t border-white/10 flex flex-col sm:flex-row justify-between items-center gap-3">
          <p className="text-xs text-white/40">© {new Date().getFullYear()} ResumeGenius. All rights reserved.</p>
          <p className="text-xs text-white/40">Made with care for job seekers everywhere.</p>
        </div>
      </footer>
    </>
  );
}