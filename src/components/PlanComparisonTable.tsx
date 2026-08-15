import { Check, X, Sparkles } from 'lucide-react';
import { PLAN_FEATURES } from '@/lib/planFeatures';
import { STANDARD_PRICE_LABEL, PREMIUM_PRICE_LABEL, BILLING_PERIOD } from '@/lib/pricing';
import PlanCtaButton from '@/components/PlanCtaButton';

interface CardDef {
  key: 'free' | 'standard' | 'premium';
  name: string;
  price: string;
  period?: string;
  description: string;
  highlighted?: boolean;
  ctaLabel: string;
  ctaClassName: string;
}

// Real prices only — PKR 799 / PKR 1,499 are what checkout actually
// charges (see src/lib/pricing.ts). No monthly/annual toggle here: there's
// no annual pricing or discount wired up anywhere in the billing logic, so
// a toggle that doesn't change what a customer's actually charged would
// just be a lie dressed up as a UI feature.
const CARDS: CardDef[] = [
  {
    key: 'free',
    name: 'Free',
    price: '$0',
    description: 'Everything you need to get started. No credit card.',
    ctaLabel: 'Get Started',
    ctaClassName: 'border border-line text-graphite hover:bg-cloud',
  },
  {
    key: 'standard',
    name: 'Standard',
    price: STANDARD_PRICE_LABEL,
    period: BILLING_PERIOD,
    description: 'Everything you need to land your next role fast.',
    highlighted: true,
    ctaLabel: 'Get Standard',
    ctaClassName: 'bg-accent text-white hover:bg-accent/90',
  },
  {
    key: 'premium',
    name: 'Premium',
    price: PREMIUM_PRICE_LABEL,
    period: BILLING_PERIOD,
    description: 'The full toolkit for a serious job search.',
    ctaLabel: 'Get Premium',
    ctaClassName: 'bg-graphite text-white hover:bg-accent',
  },
];

// Card-based plan comparison — shared between the marketing pricing
// section and the account page's plan picker (see src/lib/planFeatures.ts
// for why the underlying feature data is centralized in one place rather
// than hand-duplicated per surface). Pass `showCtas={false}` for contexts
// (like the account page, which already has its own tier-aware upgrade
// buttons) that just want the feature lists themselves.
export default function PlanComparisonTable({ showCtas = true }: { showCtas?: boolean }) {
  return (
    <div className="grid sm:grid-cols-3 gap-6 items-start">
      {CARDS.map((card) => (
        <div
          key={card.key}
          className={`relative rounded-2xl border bg-white p-8 transition ${
            card.highlighted
              ? 'border-accent shadow-2xl shadow-accent/15 sm:-translate-y-3'
              : 'border-line hover:border-graphite/20 hover:shadow-lg hover:shadow-graphite/5'
          }`}
        >
          {card.highlighted && (
            <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full bg-accent text-white text-[11px] font-semibold tracking-wide shadow-md shadow-accent/30">
              MOST POPULAR
            </span>
          )}

          <p className="font-semibold text-graphite mb-2 flex items-center gap-1.5">
            {card.key === 'premium' && <Sparkles className="w-3.5 h-3.5 text-accent" />}
            {card.name}
          </p>
          <p className="font-[family-name:var(--font-display)] text-4xl font-semibold text-graphite mb-1 tracking-tight">
            {card.price}
            {card.period && <span className="text-sm font-normal text-muted"> /{card.period.replace('per ', '')}</span>}
          </p>
          <p className="text-sm text-muted mb-7">{card.description}</p>

          <ul className="space-y-3 mb-8">
            {PLAN_FEATURES.map((row) => {
              const included = row[card.key];
              return (
                <li key={row.label} className={`flex items-start gap-2.5 text-sm ${included ? 'text-graphite' : 'text-muted/50'}`}>
                  <span
                    className={`shrink-0 w-[18px] h-[18px] rounded-full flex items-center justify-center mt-0.5 ${
                      included ? 'bg-accent/15' : 'bg-cloud'
                    }`}
                  >
                    {included ? (
                      <Check className="w-3 h-3 text-accent" strokeWidth={3} />
                    ) : (
                      <X className="w-3 h-3 text-muted/40" strokeWidth={3} />
                    )}
                  </span>
                  {row.label}
                </li>
              );
            })}
          </ul>

          {showCtas && (
            <PlanCtaButton
              plan={card.key}
              label={card.ctaLabel}
              className={`w-full py-3 rounded-xl text-sm font-medium transition ${card.ctaClassName}`}
            />
          )}
        </div>
      ))}
    </div>
  );
}
