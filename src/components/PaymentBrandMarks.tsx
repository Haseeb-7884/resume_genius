// Small, original brand-appropriate marks for the checkout UI — real
// accent colors, clean geometry/typography — used in place of generic
// Lucide icons or letter-monogram squares so the payment method picker
// reads as a real checkout rather than a placeholder.
//
// These are NOT copies of any company's registered logo artwork (no image
// files pulled from third-party logo sites, which carry real provenance/
// licensing risk for a commercial product). Mastercard's mark is just two
// overlapping circles in the right colors — simple enough to recreate
// accurately as geometry. Visa/Easypaisa/JazzCash are rendered as clean
// wordmarks in each brand's real color, not a traced logo shape.
//
// Once JazzCash/Easypaisa merchant approval comes through, swap these for
// the official assets from their merchant/developer portal (the
// legitimate source — not third-party logo-download sites) by dropping
// files into /public/logos and pointing an <img> at them here instead.

export function MastercardMark({ className = 'w-9 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 24" className={className} aria-label="Mastercard">
      <circle cx="14" cy="12" r="10" fill="#EB001B" />
      <circle cx="22" cy="12" r="10" fill="#F79E1B" />
      <path
        d="M18 4.5a10 10 0 0 1 0 15 10 10 0 0 1 0-15Z"
        fill="#FF5F00"
      />
    </svg>
  );
}

export function VisaMark({ className = 'h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 16" className={className} aria-label="Visa">
      <text x="0" y="13" fontFamily="Georgia, serif" fontStyle="italic" fontWeight="700" fontSize="16" fill="#1A1F71">
        VISA
      </text>
    </svg>
  );
}

export function EasypaisaMark({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      <div className="w-2 h-2 rounded-full bg-[#00A651]" />
      <span className="font-semibold text-[13px] tracking-tight" style={{ color: '#00A651' }}>
        easypaisa
      </span>
    </div>
  );
}

export function JazzCashMark({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      <div className="w-2 h-2 rounded-full bg-[#ED1C24]" />
      <span className="font-bold text-[13px] tracking-tight" style={{ color: '#ED1C24' }}>
        JazzCash
      </span>
    </div>
  );
}
