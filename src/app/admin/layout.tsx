'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Users, ShieldCheck, LayoutTemplate, Sparkles, Wallet, Home } from 'lucide-react';
import SidebarLayout from '@/components/SidebarLayout';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (!data.user) { router.push('/login'); return; }
        if (data.user.role !== 'admin') { router.push('/dashboard'); return; }
        setChecking(false);
      });
  }, [router]);

  const handleSignOut = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
  };

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-accent" />
      </div>
    );
  }

  return (
    <SidebarLayout
      navItems={[
        { label: 'Total Users', href: '/admin', icon: Users },
        { label: 'Homepage', href: '/admin/homepage', icon: Home },
        { label: 'Access Level', href: '/admin/access', icon: ShieldCheck },
        { label: 'Payments', href: '/admin/payments', icon: Wallet },
        { label: 'Templates', href: '/admin/templates', icon: LayoutTemplate },
        { label: 'Assistant', href: '/admin/assistant', icon: Sparkles },
      ]}
      onSignOut={handleSignOut}
    >
      {children}
    </SidebarLayout>
  );
}