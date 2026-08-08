'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, LayoutDashboard, UserRound, CreditCard, Gauge } from 'lucide-react';
import SidebarLayout, { SidebarNavItem } from '@/components/SidebarLayout';
import { PortalContext, PortalUser } from '@/components/PortalContext';
import { getEffectiveAccess } from '@/lib/access';

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<PortalUser | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const refreshUser = () => {
      fetch('/api/auth/me')
        .then((res) => res.json())
        .then((data) => {
          if (!data.user) { router.push('/login'); return; }
          if (data.user.role === 'admin') { router.push('/admin'); return; }
          setUser(data.user);
          setChecking(false);
        });
    };
    refreshUser();
    // Re-checked on an interval, not just once on mount — an admin-side
    // access/tier/permission change (or a suspension) should reach an
    // already-open tab on its own, without the user having to log out and
    // back in first.
    const interval = setInterval(refreshUser, 30000);
    return () => clearInterval(interval);
  }, [router]);

  const handleSignOut = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
  };

  if (checking || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-accent" />
      </div>
    );
  }

  const canUseProfile = getEffectiveAccess(user).buildWithProfile;

  // Profile only appears in the sidebar once it's actually unlocked — full
  // access, admin-granted medium access with buildWithProfile on, or a
  // real premium tier. Otherwise it's not just locked, it's not shown at
  // all, since there's nothing useful behind it yet for that user.
  const navItems: SidebarNavItem[] = [
    { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    ...(canUseProfile ? [{ label: 'Profile', href: '/profile', icon: UserRound }] : []),
    { label: 'ATS Score', href: '/ats-score', icon: Gauge },
    { label: 'Account', href: '/account', icon: CreditCard },
  ];

  return (
    <PortalContext.Provider value={user}>
      <SidebarLayout navItems={navItems} onSignOut={handleSignOut}>
        {children}
      </SidebarLayout>
    </PortalContext.Provider>
  );
}