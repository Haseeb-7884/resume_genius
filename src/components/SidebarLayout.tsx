'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, Home, LogOut, type LucideIcon } from 'lucide-react';

export interface SidebarNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

interface Props {
  navItems: SidebarNavItem[];
  onSignOut: () => void;
  children: React.ReactNode;
}

export default function SidebarLayout({ navItems, onSignOut, children }: Props) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Pick the single longest matching href as "active" instead of matching
  // every href that's a prefix of the current path — otherwise a parent
  // route like /admin and a child route like /admin/access both light up
  // at once when you're on the child page.
  const activeHref = navItems
    .map((item) => item.href)
    .filter((href) => pathname === href || pathname.startsWith(href + '/'))
    .sort((a, b) => b.length - a.length)[0];

  const isActive = (href: string) => href === activeHref;

  const navContent = (
    <>
      <Link href="/" className="font-[family-name:var(--font-display)] font-semibold text-lg tracking-tight text-graphite px-2 mb-8 block">
        Resume<span className="text-accent">Genius</span>
      </Link>

      <nav className="flex-1 space-y-1">
        {navItems.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                active ? 'bg-graphite text-white' : 'text-graphite hover:bg-cloud'
              }`}
            >
              <item.icon className="w-4 h-4" /> {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="pt-4 mt-4 border-t border-line space-y-1">
        <Link
          href="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-muted hover:bg-cloud hover:text-graphite transition"
        >
          <Home className="w-4 h-4" /> Home
        </Link>
        <button
          onClick={onSignOut}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-muted hover:bg-cloud hover:text-red-500 transition"
        >
          <LogOut className="w-4 h-4" /> Sign out
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen lg:flex">
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 border-r border-line bg-white p-5 z-20">
        {navContent}
      </aside>

      <div className="lg:hidden sticky top-0 z-30 flex items-center justify-between h-14 px-4 border-b border-line bg-white/90 backdrop-blur-sm">
        <Link href="/" className="font-[family-name:var(--font-display)] font-semibold text-base tracking-tight text-graphite">
          Resume<span className="text-accent">Genius</span>
        </Link>
        <button onClick={() => setMobileOpen(true)} className="text-graphite p-1.5" aria-label="Open menu">
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 bg-white p-5 flex flex-col shadow-2xl">
            <button onClick={() => setMobileOpen(false)} className="self-end text-muted p-1.5 mb-2" aria-label="Close menu">
              <X className="w-5 h-5" />
            </button>
            {navContent}
          </div>
        </div>
      )}

      <main className="flex-1 lg:pl-64 min-h-screen">
        {children}
      </main>
    </div>
  );
}