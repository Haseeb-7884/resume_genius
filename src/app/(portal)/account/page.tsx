'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Sparkles } from 'lucide-react';
import { usePortalUser } from '@/components/PortalContext';
import { STANDARD_PRICE_LABEL, PREMIUM_PRICE_LABEL, BILLING_PERIOD } from '@/lib/pricing';
import { PLAN_FEATURES } from '@/lib/planFeatures';
import PlanComparisonTable from '@/components/PlanComparisonTable';

// Same PLAN_FEATURES data the marketing pricing table uses (see
// src/lib/planFeatures.ts) — each card below shows the delta over the tier
// beneath it ("everything in Free, plus:"), derived from that shared list
// instead of a separately hand-maintained one, so this can't drift from the
// marketing page's version again.
const freeFeatures = PLAN_FEATURES.filter((f) => f.free);
const standardOnlyFeatures = PLAN_FEATURES.filter((f) => f.standard && !f.free);
const premiumOnlyFeatures = PLAN_FEATURES.filter((f) => f.premium && !f.standard);

export default function AccountPage() {
  const router = useRouter();
  const user = usePortalUser();
  const [tier, setTier] = useState(user.tier);
  const [switching, setSwitching] = useState(false);

  const handleDowngrade = async () => {
    setSwitching(true);
    const res = await fetch('/api/account/tier', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tier: 'free' }),
    });
    const data = await res.json();
    setSwitching(false);
    if (data.tier) setTier(data.tier);
  };

  const effectivePlan =
    user.accessLevel === 'full' ? 'Full access (admin-granted)' :
    user.accessLevel === 'medium' ? 'Custom access (admin-managed)' :
    tier === 'premium' ? 'Premium' :
    tier === 'standard' ? 'Standard' : 'Free';

  return (
    <div className="max-w-5xl mx-auto px-6 py-10 lg:py-16">
      <p className="font-[family-name:var(--font-data)] text-xs tracking-[0.2em] text-accent font-semibold mb-3">ACCOUNT</p>
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold text-graphite mb-2">Plan & billing</h1>
      <p className="text-sm text-muted mb-10">Current plan: <span className="text-graphite font-medium">{effectivePlan}</span></p>

      {user.accessLevel !== 'limited' && (
        <div className="mb-8 p-4 rounded-xl bg-accent/5 border border-accent/20 text-sm text-graphite">
          Your access is managed directly by an administrator, so changing your plan below won&apos;t affect what you can use right now.
        </div>
      )}

      <div className="grid sm:grid-cols-3 gap-6 mb-12">
        <div className={`rounded-2xl border p-6 ${tier === 'free' ? 'border-2 border-graphite' : 'border-line'}`}>
          <p className="font-semibold text-graphite mb-1">Free</p>
          <p className="font-[family-name:var(--font-display)] text-xl font-semibold text-graphite mb-1">$0</p>
          <p className="text-sm text-muted mb-4">Everything you need to get started</p>
          <ul className="space-y-2 text-sm text-graphite/80 mb-5">
            {freeFeatures.map((f) => (
              <li key={f.label} className="flex items-center gap-2"><Check className="w-4 h-4 text-accent shrink-0" /> {f.label}</li>
            ))}
          </ul>
          <button
            onClick={handleDowngrade}
            disabled={switching || tier === 'free'}
            className="w-full px-4 py-2.5 border border-line rounded-xl text-sm font-medium hover:bg-cloud transition disabled:opacity-50"
          >
            {tier === 'free' ? 'Current plan' : 'Downgrade to Free'}
          </button>
        </div>

        <div className={`rounded-2xl border p-6 relative ${tier === 'standard' ? 'border-2 border-graphite' : 'border-line'}`}>
          <span className="absolute -top-3 left-6 px-2.5 py-0.5 rounded-full bg-accent text-white text-xs font-medium">Standard</span>
          <p className="font-semibold text-graphite mb-1 mt-2">Standard</p>
          <p className="font-[family-name:var(--font-display)] text-xl font-semibold text-graphite mb-1">
            {STANDARD_PRICE_LABEL} <span className="text-xs font-normal text-muted">/ {BILLING_PERIOD}</span>
          </p>
          <p className="text-sm text-muted mb-4">Everything in Free, plus:</p>
          <ul className="space-y-2 text-sm text-graphite/80 mb-5">
            {standardOnlyFeatures.map((f) => (
              <li key={f.label} className="flex items-center gap-2"><Check className="w-4 h-4 text-accent shrink-0" /> {f.label}</li>
            ))}
          </ul>
          <button
            onClick={() => router.push('/checkout?plan=standard')}
            disabled={tier === 'standard' || tier === 'premium'}
            className="w-full px-4 py-2.5 bg-accent text-white rounded-xl text-sm font-medium hover:bg-accent/90 transition disabled:opacity-50"
          >
            {tier === 'premium' ? 'Included in Premium' : tier === 'standard' ? 'Current plan' : 'Upgrade to Standard'}
          </button>
        </div>

        <div className={`rounded-2xl border p-6 relative ${tier === 'premium' ? 'border-2 border-graphite' : 'border-line'}`}>
          <span className="absolute -top-3 left-6 px-2.5 py-0.5 rounded-full bg-graphite text-white text-xs font-medium flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> Premium
          </span>
          <p className="font-semibold text-graphite mb-1 mt-2">Premium</p>
          <p className="font-[family-name:var(--font-display)] text-xl font-semibold text-graphite mb-1">
            {PREMIUM_PRICE_LABEL} <span className="text-xs font-normal text-muted">/ {BILLING_PERIOD}</span>
          </p>
          <p className="text-sm text-muted mb-4">Everything in Standard, plus:</p>
          <ul className="space-y-2 text-sm text-graphite/80 mb-5">
            {premiumOnlyFeatures.map((f) => (
              <li key={f.label} className="flex items-center gap-2"><Check className="w-4 h-4 text-accent shrink-0" /> {f.label}</li>
            ))}
          </ul>
          <button
            onClick={() => router.push('/checkout?plan=premium')}
            disabled={tier === 'premium'}
            className="w-full px-4 py-2.5 bg-graphite text-white rounded-xl text-sm font-medium hover:bg-accent transition disabled:opacity-50"
          >
            {tier === 'premium' ? 'Current plan' : 'Upgrade to Premium'}
          </button>
        </div>
      </div>

      <p className="font-semibold text-graphite mb-4">Full feature comparison</p>
      <div className="mb-12">
        <PlanComparisonTable showCtas={false} />
      </div>

      <div className="rounded-2xl border border-line p-6">
        <p className="font-semibold text-graphite mb-1">AI credits</p>
        <p className="text-sm text-graphite mb-1">
          {user.aiCredits.remaining} remaining <span className="text-muted">· {user.aiCredits.used} used</span>
        </p>
        <p className="text-sm text-muted">
          Spark regenerates wording on your profile and resume fields on Standard and Premium plans. Purchasing extra credits isn&apos;t available yet.
        </p>
      </div>
    </div>
  );
}
