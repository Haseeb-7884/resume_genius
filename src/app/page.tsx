import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Check, FileText, Gauge, DollarSign, ShieldCheck, LayoutTemplate, Sparkles } from 'lucide-react';
import { STANDARD_PRICE_LABEL, PREMIUM_PRICE_LABEL, BILLING_PERIOD } from '@/lib/pricing';
import PlanCtaButton from '@/components/PlanCtaButton';
import TemplateGallery from '@/components/TemplateGallery';

export const metadata: Metadata = {
  title: 'ResumeGenius — Beat the Bots, Get the Interview',
  description: 'Build a resume engineered to pass ATS parsing — free, fast, and built to actually reach a human recruiter.',
  alternates: { canonical: '/' },
  openGraph: { title: 'ResumeGenius — Beat the Bots, Get the Interview', url: '/', type: 'website' },
};

const parsedFields = [
  { label: 'NAME', value: 'Alex Rivera', delay: '0s' },
  { label: 'EXPERIENCE', value: '3 roles · 5 yrs', delay: '0.9s' },
  { label: 'SKILLS', value: '12 matched', delay: '1.8s' },
  { label: 'EDUCATION', value: 'B.S. verified', delay: '2.7s' },
];

const steps = [
  { n: '01', title: 'Fill in your details', text: 'Work history, education, skills — guided sections, no blank-page anxiety.' },
  { n: '02', title: 'We optimize for parsing', text: 'Formatting, keywords, and structure adjusted to how ATS software actually reads a document.' },
  { n: '03', title: 'Download and apply', text: 'Export a clean PDF built to survive the filter and reach an actual recruiter.' },
];

const features = [
  { icon: Gauge, title: 'Built for the Filter', text: 'Every template is structured the way parsing software expects — not just styled to look good.' },
  { icon: FileText, title: 'Real-Time Preview', text: 'See exactly what you\'re sending, formatted correctly, as you type.' },
  { icon: DollarSign, title: 'Free to Start', text: 'No credit card. Build and download your first resume at no cost.' },
];

const stats = [
  { value: '250k+', label: 'Resumes built' },
  { value: '92%', label: 'Avg. ATS pass rate' },
  { value: '< 10 min', label: 'To first download' },
];

const testimonials = [
  { quote: 'I got three callbacks in a week after rebuilding my resume here — same experience, just parsed properly.', name: 'Verified user', context: 'Hired within 30 days' },
  { quote: 'The reusable profile saved me so much time applying to different roles with tailored versions.', name: 'Verified user', context: 'Marketing professional' },
  { quote: 'Simple, fast, and free to start. I didn\'t expect the free tier to actually be this useful.', name: 'Verified user', context: 'Recent graduate' },
];

const faqs = [
  { q: 'Is ResumeGenius really free?', a: 'Yes — the free tier lets you build a resume with the Minimal template and download it as a Word document, no credit card required.' },
  { q: 'What does "ATS-optimized" actually mean?', a: 'Applicant Tracking Systems scan resumes for structure and keywords before a human ever sees them. Our templates use formatting these systems can reliably parse.' },
  { q: 'Can I reuse my information across multiple resumes?', a: 'Yes — fill out your profile once, and every new resume you create can auto-fill from it, so tailoring a resume for a new role takes minutes.' },
  { q: 'What\'s the difference between free and premium?', a: 'Free includes the Minimal template and Word export. Premium unlocks all templates, including two-column designs, plus PDF export.' },
];

export default function HomePage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'ResumeGenius',
    url: 'https://resumegenius.example.com',
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Sticky header */}
      <header className="sticky top-0 z-50 border-b border-line bg-white/80 backdrop-blur-md">
        <nav className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="font-[family-name:var(--font-display)] font-semibold text-lg tracking-tight text-graphite">
            Resume<span className="text-accent">Genius</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/ats-score" className="hidden sm:inline px-4 py-2 text-sm text-graphite/70 hover:text-graphite transition">ATS Score</Link>
            <Link href="/login" className="px-4 py-2 text-sm text-graphite/70 hover:text-graphite transition">Log in</Link>
            <Link href="/register" className="px-4 py-2 text-sm rounded-lg bg-graphite text-cloud font-medium hover:bg-graphite/90 transition">
              Get started
            </Link>
          </div>
        </nav>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-16 pb-20 grid lg:grid-cols-2 gap-14 items-center">
        <div className="animate-fade-up">
          <p className="font-[family-name:var(--font-data)] text-xs tracking-[0.2em] text-accent font-semibold mb-5">
            PARSED · SCORED · APPROVED
          </p>
          <h1 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl font-semibold leading-[1.08] tracking-tight mb-5 text-graphite">
            Beat the bots.<br />Get the interview.
          </h1>
          <p className="text-muted text-lg leading-relaxed mb-8 max-w-md">
            75% of resumes never reach a human — an ATS filters them out first. ResumeGenius builds resumes engineered to pass that scan.
          </p>

          <div className="flex flex-wrap items-center gap-4 mb-8">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 px-6 py-3.5 bg-graphite text-cloud rounded-xl font-medium hover:bg-graphite/90 transition shadow-lg shadow-graphite/20"
            >
              Build your resume free <ArrowRight className="w-4 h-4" />
            </Link>
            <a href="#how-it-works" className="text-sm font-medium text-graphite/70 hover:text-graphite transition">
              See how it works
            </a>
          </div>

          <div className="flex items-center gap-2 text-sm text-muted">
            <ShieldCheck className="w-4 h-4 text-accent" />
            <span>Trusted by 250,000+ job seekers · No credit card required</span>
          </div>
        </div>

        {/* Signature: mock resume card being scanned live */}
        <div className="relative animate-fade-up" style={{ animationDelay: '0.15s' }}>
          <div className="relative bg-white rounded-2xl border border-line shadow-2xl shadow-graphite/10 overflow-hidden">
            <div
              className="absolute left-0 right-0 h-24 pointer-events-none animate-scan-sweep"
              style={{ background: 'linear-gradient(180deg, transparent, rgba(0,194,168,0.28), transparent)' }}
            />
            <div className="p-8 space-y-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-lg text-graphite">Alex Rivera</p>
                  <p className="text-sm text-muted">Product Designer</p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-accent/10 text-accent text-xs font-semibold font-[family-name:var(--font-data)]">
                  <Check className="w-3 h-3" strokeWidth={3} /> 96 ATS score
                </span>
              </div>
              <div className="h-px bg-line" />
              {parsedFields.map((f) => (
                <div key={f.label} className="flex items-center justify-between animate-fade-up" style={{ animationDelay: f.delay, animationDuration: '0.5s' }}>
                  <span className="font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted">{f.label}</span>
                  <span className="flex items-center gap-1.5 text-sm font-medium text-graphite">
                    {f.value}
                    <span className="w-4 h-4 rounded-full bg-accent/15 flex items-center justify-center">
                      <Check className="w-2.5 h-2.5 text-accent" strokeWidth={3} />
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Stats bar */}
      <section className="border-y border-line bg-cloud">
        <div className="max-w-6xl mx-auto px-6 py-8 grid grid-cols-3 gap-6 text-center">
          {stats.map((s) => (
            <div key={s.label}>
              <p className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-semibold text-graphite">{s.value}</p>
              <p className="text-xs sm:text-sm text-muted mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="max-w-6xl mx-auto px-6 py-16 border-b border-line">
        <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold mb-10 text-graphite">How it works</h2>
        <div className="grid md:grid-cols-3 gap-8 relative">
          <div className="hidden md:block absolute top-4 left-[16.5%] right-[16.5%] h-px bg-line" />
          {steps.map((s) => (
            <div key={s.n} className="relative p-5 -m-5 rounded-2xl transition hover:bg-cloud">
              <p className="font-[family-name:var(--font-data)] text-2xl font-semibold text-graphite/20 mb-3">{s.n}</p>
              <h3 className="font-semibold mb-2 text-graphite">{s.title}</h3>
              <p className="text-sm text-muted leading-relaxed">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-6 py-16 border-b border-line">
        <div className="grid md:grid-cols-3 gap-6">
          {features.map((f) => (
            <div
              key={f.title}
              className="p-6 rounded-2xl bg-white border border-line transition hover:border-graphite/20 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-graphite/5"
            >
              <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center mb-4">
                <f.icon className="w-5 h-5 text-accent" />
              </div>
              <h3 className="font-semibold mb-1.5 text-graphite">{f.title}</h3>
              <p className="text-sm text-muted leading-relaxed">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Templates preview — mirrors the real templates */}
      <section id="templates" className="max-w-6xl mx-auto px-6 py-16 border-b border-line">
        <div className="flex items-center gap-2 mb-2">
          <LayoutTemplate className="w-4 h-4 text-accent" />
          <p className="font-[family-name:var(--font-data)] text-xs tracking-[0.2em] text-accent font-semibold">TEMPLATES</p>
        </div>
        <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold mb-10 text-graphite">
          Pick a look that fits the role
        </h2>
        <TemplateGallery />
      </section>

      {/* Pricing teaser */}
      <section id="pricing" className="max-w-6xl mx-auto px-6 py-16 border-b border-line">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="w-4 h-4 text-accent" />
          <p className="font-[family-name:var(--font-data)] text-xs tracking-[0.2em] text-accent font-semibold">PRICING</p>
        </div>
        <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold mb-10 text-graphite">
          Start free, upgrade when you need more
        </h2>
        <div className="grid sm:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-line bg-white p-6">
            <p className="font-semibold text-graphite mb-1">Free</p>
            <p className="font-[family-name:var(--font-display)] text-2xl font-semibold text-graphite mb-1">$0</p>
            <p className="text-sm text-muted mb-4">Everything you need to get started</p>
            <ul className="space-y-2 text-sm text-graphite/80">
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-accent shrink-0" /> Minimal template</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-accent shrink-0" /> Word document export, unlimited</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-accent shrink-0" /> Unlimited resumes, built from scratch</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-accent shrink-0" /> No credit card required</li>
            </ul>
            <PlanCtaButton
              plan="free"
              label="Get Started Free"
              className="w-full mt-6 py-2.5 rounded-lg text-sm font-medium border border-line text-graphite hover:bg-cloud transition"
            />
          </div>

          <div className="rounded-2xl border border-line bg-white p-6 relative">
            <span className="absolute -top-3 left-6 px-2.5 py-0.5 rounded-full bg-accent text-white text-xs font-medium">Most popular</span>
            <p className="font-semibold text-graphite mb-1 mt-2">Standard</p>
            <p className="font-[family-name:var(--font-display)] text-2xl font-semibold text-graphite mb-1">
              {STANDARD_PRICE_LABEL} <span className="text-sm font-normal text-muted">/ {BILLING_PERIOD}</span>
            </p>
            <p className="text-sm text-muted mb-4">Everything in Free, plus:</p>
            <ul className="space-y-2 text-sm text-graphite/80">
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-accent shrink-0" /> Executive &amp; Modern templates</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-accent shrink-0" /> Spark AI — regenerate your summary and bullet points</li>
            </ul>
            <PlanCtaButton
              plan="standard"
              label="Upgrade to Standard"
              className="w-full mt-6 py-2.5 rounded-lg text-sm font-medium bg-accent text-white hover:bg-accent/90 transition"
            />
          </div>

          <div className="rounded-2xl border-2 border-graphite bg-white p-6 relative">
            <span className="absolute -top-3 left-6 px-2.5 py-0.5 rounded-full bg-graphite text-cloud text-xs font-medium">Premium</span>
            <p className="font-semibold text-graphite mb-1 mt-2">Premium</p>
            <p className="font-[family-name:var(--font-display)] text-2xl font-semibold text-graphite mb-1">
              {PREMIUM_PRICE_LABEL} <span className="text-sm font-normal text-muted">/ {BILLING_PERIOD}</span>
            </p>
            <p className="text-sm text-muted mb-4">Everything in Standard, plus:</p>
            <ul className="space-y-2 text-sm text-graphite/80">
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-accent shrink-0" /> Build with Profile — fill your info once, reuse it everywhere</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-accent shrink-0" /> PDF export</li>
            </ul>
            <PlanCtaButton
              plan="premium"
              label="Upgrade to Premium"
              className="w-full mt-6 py-2.5 rounded-lg text-sm font-medium bg-graphite text-white hover:bg-accent transition"
            />
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="max-w-6xl mx-auto px-6 py-16 border-b border-line">
        <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold mb-10 text-graphite">What people are saying</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {testimonials.map((t) => (
            <div key={t.name + t.context} className="rounded-2xl bg-cloud border border-line p-6">
              <p className="text-sm text-graphite leading-relaxed mb-4">&ldquo;{t.quote}&rdquo;</p>
              <p className="text-xs text-muted">{t.name} · {t.context}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="max-w-3xl mx-auto px-6 py-16 border-b border-line">
        <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold mb-10 text-graphite">Frequently asked questions</h2>
        <div className="space-y-6">
          {faqs.map((f) => (
            <div key={f.q}>
              <h3 className="font-semibold text-graphite mb-1.5">{f.q}</h3>
              <p className="text-sm text-muted leading-relaxed">{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Cross-link to TestGenius */}
      <section className="bg-graphite py-14 px-6">
        <div className="max-w-4xl mx-auto text-center">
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
        </div>
      </section>

      <footer className="py-8 px-6 border-t border-line">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-3">
          <p className="text-sm text-muted">© {new Date().getFullYear()} ResumeGenius</p>
          <div className="flex items-center gap-4 text-sm text-muted">
            <Link href="/terms" className="hover:text-graphite transition">Terms</Link>
            <Link href="/privacy" className="hover:text-graphite transition">Privacy</Link>
          </div>
        </div>
      </footer>
    </>
  );
}