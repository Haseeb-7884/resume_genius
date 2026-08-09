import { Check, X, Sparkles } from 'lucide-react';
import { PLAN_FEATURES } from '@/lib/planFeatures';
import { STANDARD_PRICE_LABEL, PREMIUM_PRICE_LABEL, BILLING_PERIOD } from '@/lib/pricing';
import PlanCtaButton from '@/components/PlanCtaButton';

function Mark({ included }: { included: boolean }) {
  return included ? (
    <Check className="w-4 h-4 text-accent mx-auto" />
  ) : (
    <X className="w-4 h-4 text-muted/40 mx-auto" />
  );
}

// Full feature-by-feature comparison, shared between the marketing pricing
// section and the account page's plan picker — see src/lib/planFeatures.ts
// for why this data is centralized. Pass `showCtas={false}` for contexts
// (like the account page, which already has its own upgrade buttons above)
// that just want the table itself.
export default function PlanComparisonTable({ showCtas = true }: { showCtas?: boolean }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-white">
      <table className="w-full min-w-[640px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-line">
            <th className="text-left font-medium text-muted p-5 w-[38%]">Feature</th>
            <th className="p-5 text-center align-top">
              <p className="font-semibold text-graphite mb-1">Free</p>
              <p className="font-[family-name:var(--font-display)] text-lg font-semibold text-graphite">$0</p>
            </th>
            <th className="p-5 text-center align-top bg-accent/5">
              <p className="font-semibold text-graphite mb-1">Standard</p>
              <p className="font-[family-name:var(--font-display)] text-lg font-semibold text-graphite">
                {STANDARD_PRICE_LABEL}
              </p>
              <p className="text-[11px] text-muted">/ {BILLING_PERIOD}</p>
            </th>
            <th className="p-5 text-center align-top">
              <p className="font-semibold text-graphite mb-1 flex items-center justify-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-accent" /> Premium
              </p>
              <p className="font-[family-name:var(--font-display)] text-lg font-semibold text-graphite">
                {PREMIUM_PRICE_LABEL}
              </p>
              <p className="text-[11px] text-muted">/ {BILLING_PERIOD}</p>
            </th>
          </tr>
        </thead>
        <tbody>
          {PLAN_FEATURES.map((row, i) => (
            <tr key={row.label} className={i % 2 === 1 ? 'bg-cloud/50' : ''}>
              <td className="p-4 pl-5 text-graphite/90">{row.label}</td>
              <td className="p-4 text-center"><Mark included={row.free} /></td>
              <td className="p-4 text-center bg-accent/5"><Mark included={row.standard} /></td>
              <td className="p-4 text-center"><Mark included={row.premium} /></td>
            </tr>
          ))}
        </tbody>
        {showCtas && (
          <tfoot>
            <tr className="border-t border-line">
              <td className="p-5" />
              <td className="p-5">
                <PlanCtaButton
                  plan="free"
                  label="Get Started"
                  className="w-full py-2.5 rounded-lg text-sm font-medium border border-line text-graphite hover:bg-cloud transition"
                />
              </td>
              <td className="p-5 bg-accent/5">
                <PlanCtaButton
                  plan="standard"
                  label="Upgrade"
                  className="w-full py-2.5 rounded-lg text-sm font-medium bg-accent text-white hover:bg-accent/90 transition"
                />
              </td>
              <td className="p-5">
                <PlanCtaButton
                  plan="premium"
                  label="Upgrade"
                  className="w-full py-2.5 rounded-lg text-sm font-medium bg-graphite text-white hover:bg-accent transition"
                />
              </td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
