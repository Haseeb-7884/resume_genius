'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Loader2, CheckCircle2, XCircle, Clock } from 'lucide-react';

const POLL_INTERVAL_MS = 2000;
const MAX_POLLS = 15; // ~30s — the webhook is usually near-instant, this is just headroom

type ViewState = 'checking' | 'completed' | 'failed' | 'timeout' | 'error';

export default function CheckoutCallbackPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-accent" />
      </div>
    }>
      <CheckoutCallbackContent />
    </Suspense>
  );
}

function CheckoutCallbackContent() {
  const searchParams = useSearchParams();
  // `tracker` is what Safepay's own redirect reliably appends — see
  // create-session's comment for why a custom `?payment=` param isn't used
  // as the primary key here (it doesn't survive Safepay's own append
  // logic cleanly). `payment` is read too, only as a fallback.
  const tracker = searchParams.get('tracker');
  const paymentId = searchParams.get('payment');
  const [view, setView] = useState<ViewState>('checking');
  const [plan, setPlan] = useState<string | null>(null);
  const attemptsRef = useRef(0);

  useEffect(() => {
    if (!tracker && !paymentId) {
      setView('error');
      return;
    }

    let cancelled = false;
    const query = tracker ? `tracker=${encodeURIComponent(tracker)}` : `payment=${encodeURIComponent(paymentId!)}`;

    const poll = async () => {
      try {
        const res = await fetch(`/api/payments/safepay/status?${query}`);
        const data = await res.json();
        if (cancelled) return;

        if (!res.ok) { setView('error'); return; }
        if (data.status === 'completed') { setPlan(data.plan); setView('completed'); return; }
        if (data.status === 'failed') { setView('failed'); return; }

        attemptsRef.current += 1;
        if (attemptsRef.current >= MAX_POLLS) { setView('timeout'); return; }
        setTimeout(poll, POLL_INTERVAL_MS);
      } catch {
        if (!cancelled) setView('error');
      }
    };

    poll();
    return () => { cancelled = true; };
  }, [tracker, paymentId]);

  const content = {
    checking: {
      icon: <Loader2 className="w-6 h-6 animate-spin text-accent" />,
      bg: 'bg-accent/10',
      title: 'Confirming your payment…',
      body: "This usually takes just a few seconds — don't close this page.",
    },
    completed: {
      icon: <CheckCircle2 className="w-6 h-6 text-accent" />,
      bg: 'bg-accent/10',
      title: `You're upgraded to ${plan === 'standard' ? 'Standard' : 'Premium'}`,
      body: 'Your payment went through and your plan is now active.',
    },
    failed: {
      icon: <XCircle className="w-6 h-6 text-red-500" />,
      bg: 'bg-red-50',
      title: 'Payment did not go through',
      body: 'No charge was completed. You can try again from the checkout page.',
    },
    timeout: {
      icon: <Clock className="w-6 h-6 text-amber-500" />,
      bg: 'bg-amber-50',
      title: 'Still processing',
      body: "This is taking longer than usual. If your card was charged, your plan will update shortly — check your Account page in a minute.",
    },
    error: {
      icon: <XCircle className="w-6 h-6 text-red-500" />,
      bg: 'bg-red-50',
      title: 'Something went wrong',
      body: "We couldn't confirm this payment's status. Check your Account page, or try checking out again.",
    },
  }[view];

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="max-w-md w-full text-center">
        <div className={`w-14 h-14 rounded-full mx-auto mb-6 flex items-center justify-center ${content.bg}`}>
          {content.icon}
        </div>
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-graphite mb-2">
          {content.title}
        </h1>
        <p className="text-sm text-muted mb-8">{content.body}</p>
        {view !== 'checking' && (
          <Link href="/account" className="inline-flex items-center gap-2 px-6 py-3 bg-graphite text-white rounded-xl font-medium hover:bg-accent transition">
            Back to Account
          </Link>
        )}
      </div>
    </div>
  );
}
