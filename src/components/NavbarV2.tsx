'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';

const LINKS = [
  { href: '#templates', label: 'Templates', anchor: true },
  { href: '#pricing', label: 'Pricing', anchor: true },
  { href: '/ats-score', label: 'ATS Checker', anchor: false },
  { href: '#faq', label: 'FAQ', anchor: true },
];

// Alternate homepage navbar — shown when the admin's Homepage setting
// (src/app/admin/homepage) is set to "new". Simpler than the default
// header: just section links plus a single outlined Login button, no
// second colored CTA pill — the primary CTA lives in HeroSectionV2
// instead. Includes an actual mobile hamburger menu (the default header
// just hides its links below `md`, but this variant needs a real
// fallback since it's meant to match a reference layout that has one).
export default function NavbarV2() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-white">
      <nav className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link href="/" className="font-[family-name:var(--font-display)] font-semibold text-lg tracking-tight text-graphite">
          Resume<span className="text-accent">Genius</span>
        </Link>

        <div className="hidden md:flex items-center gap-1">
          {LINKS.map((l) =>
            l.anchor ? (
              <a key={l.label} href={l.href} className="px-3.5 py-2 text-sm text-graphite/70 hover:text-graphite transition">{l.label}</a>
            ) : (
              <Link key={l.label} href={l.href} className="px-3.5 py-2 text-sm text-graphite/70 hover:text-graphite transition">{l.label}</Link>
            )
          )}
        </div>

        <Link
          href="/login"
          className="hidden md:inline-flex px-5 py-2.5 text-sm rounded-lg border border-line font-medium text-graphite hover:border-graphite/30 hover:bg-cloud transition"
        >
          Login
        </Link>

        <button
          onClick={() => setOpen((v) => !v)}
          className="md:hidden p-2 text-graphite"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </nav>

      {open && (
        <div className="md:hidden border-t border-line bg-white px-6 py-4 flex flex-col gap-1">
          {LINKS.map((l) =>
            l.anchor ? (
              <a key={l.label} href={l.href} onClick={() => setOpen(false)} className="px-2 py-2.5 text-sm text-graphite/80 hover:text-graphite transition">{l.label}</a>
            ) : (
              <Link key={l.label} href={l.href} onClick={() => setOpen(false)} className="px-2 py-2.5 text-sm text-graphite/80 hover:text-graphite transition">{l.label}</Link>
            )
          )}
          <Link
            href="/login"
            onClick={() => setOpen(false)}
            className="mt-2 text-center px-5 py-2.5 text-sm rounded-lg border border-line font-medium text-graphite hover:bg-cloud transition"
          >
            Login
          </Link>
        </div>
      )}
    </header>
  );
}
