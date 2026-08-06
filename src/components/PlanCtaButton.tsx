'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

type Plan = 'free' | 'standard' | 'premium';

// Homepage pricing-card CTA. Always checks live login state before deciding
// where to send the click — never assumes the visitor is signed in just
// because a session cookie might exist, and never lands a signed-out
// visitor straight on checkout. Free just needs an account; Standard/
// Premium need one AND checkout, with `next` carrying the destination
// through login/register so the user lands back on checkout afterward.
export default function PlanCtaButton({
  plan,
  label,
  className,
}: {
  plan: Plan;
  label: string;
  className?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    let loggedIn = false;
    try {
      const res = await fetch('/api/auth/me');
      const data = await res.json();
      loggedIn = !!data?.user;
    } catch {
      loggedIn = false;
    }

    if (plan === 'free') {
      router.push(loggedIn ? '/dashboard' : '/register');
      return;
    }

    const checkoutPath = `/checkout?plan=${plan}`;
    router.push(loggedIn ? checkoutPath : `/register?next=${encodeURIComponent(checkoutPath)}`);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      className={className}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : label}
    </button>
  );
}
