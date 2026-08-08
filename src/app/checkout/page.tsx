'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, Lock, ShieldCheck, Smartphone, Building2,
  Loader2, CheckCircle2, Upload, Clock, FlaskConical,
} from 'lucide-react';
import { STANDARD_PRICE_LABEL, PREMIUM_PRICE_LABEL, BILLING_PERIOD } from '@/lib/pricing';
import { MastercardMark, VisaMark, EasypaisaMark, JazzCashMark } from '@/components/PaymentBrandMarks';

type PaymentMethod = 'local' | 'card' | 'bank';
type LocalProvider = 'easypaisa' | 'jazzcash';
type Plan = 'standard' | 'premium';

interface SessionUser {
  id: string;
  name: string;
  email: string;
}

// ---- Formatting/validation helpers — keep the form feeling like a real
// card checkout (grouped digits, MM/YY slash, Luhn check) even though
// nothing here talks to a live gateway yet. ----

function formatCardNumber(raw: string) {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

function luhnCheck(digits: string) {
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = parseInt(digits[i], 10);
    if (shouldDouble) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    shouldDouble = !shouldDouble;
  }
  return digits.length > 0 && sum % 10 === 0;
}

function formatExpiry(raw: string) {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function isExpiryValid(value: string) {
  const match = /^(\d{2})\/(\d{2})$/.exec(value);
  if (!match) return false;
  const month = parseInt(match[1], 10);
  if (month < 1 || month > 12) return false;
  const year = 2000 + parseInt(match[2], 10);
  const now = new Date();
  const expiryEnd = new Date(year, month, 1); // first day of the month *after* expiry
  return expiryEnd > now;
}

function formatPakistaniPhone(raw: string) {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 4) return digits;
  return `${digits.slice(0, 4)} ${digits.slice(4)}`;
}

function isPakistaniPhoneValid(value: string) {
  const digits = value.replace(/\D/g, '');
  return /^03\d{9}$/.test(digits);
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-accent" />
      </div>
    }>
      <CheckoutContent />
    </Suspense>
  );
}

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const plan: Plan = searchParams.get('plan') === 'standard' ? 'standard' : 'premium';
  const planLabel = plan === 'standard' ? 'Standard' : 'Premium';
  const planPrice = plan === 'standard' ? STANDARD_PRICE_LABEL : PREMIUM_PRICE_LABEL;

  const [user, setUser] = useState<SessionUser | null>(null);
  const [checking, setChecking] = useState(true);

  const [method, setMethod] = useState<PaymentMethod>('local');
  const [localProvider, setLocalProvider] = useState<LocalProvider>('easypaisa');

  const [phone, setPhone] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardName, setCardName] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [senderName, setSenderName] = useState('');
  const [txnRef, setTxnRef] = useState('');

  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ status: string; reference: string } | null>(null);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (!data.user) {
          router.push(`/login?next=${encodeURIComponent(`/checkout?plan=${plan}`)}`);
          return;
        }
        setUser(data.user);
        setChecking(false);
      });
  }, [router, plan]);

  const cardDigits = cardNumber.replace(/\D/g, '');
  const cardNumberValid = cardDigits.length === 16 && luhnCheck(cardDigits);
  const expiryValid = isExpiryValid(expiry);
  const cvvValid = /^\d{3,4}$/.test(cvv);
  const phoneValid = isPakistaniPhoneValid(phone);

  const isFormValid =
    method === 'local' ? phoneValid :
    method === 'card' ? cardNumberValid && !!cardName.trim() && expiryValid && cvvValid :
    senderName.trim().length > 0 && txnRef.trim().length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!isFormValid) return;
    setSubmitting(true);

    const payload =
      method === 'local' ? { plan, method: localProvider, details: { phone: phone.replace(/\D/g, '') } } :
      method === 'card' ? { plan, method: 'card', details: { cardLast4: cardDigits.slice(-4), cardName, expiry } } :
      { plan, method: 'bank_transfer', details: { senderName, txnRef } };

    const res = await fetch('/api/payments/initiate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    setSubmitting(false);
    if (data.payment) setResult(data.payment);
  };

  if (checking || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-accent" />
      </div>
    );
  }

  if (result) {
    const isPending = result.status === 'awaiting_verification';
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <div className="max-w-md w-full text-center">
          <div className={`w-14 h-14 rounded-full mx-auto mb-6 flex items-center justify-center ${isPending ? 'bg-amber-50' : 'bg-accent/10'}`}>
            {isPending ? <Clock className="w-6 h-6 text-amber-500" /> : <CheckCircle2 className="w-6 h-6 text-accent" />}
          </div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-graphite mb-2">
            {isPending ? 'Submitted — awaiting verification' : 'Payment submitted'}
          </h1>
          <p className="text-sm text-muted mb-1">
            {isPending
              ? `We'll confirm your bank transfer and activate ${planLabel} within 24 hours.`
              : 'Your payment is being processed. This can take a few minutes.'}
          </p>
          <p className="text-xs text-muted mb-8">Reference: <span className="font-[family-name:var(--font-data)] text-graphite">{result.reference}</span></p>
          <Link href="/account" className="inline-flex items-center gap-2 px-6 py-3 bg-graphite text-white rounded-xl font-medium hover:bg-accent transition">
            Back to Account
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cloud">
      <header className="border-b border-line bg-white">
        <nav className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/account" className="flex items-center gap-1.5 text-sm text-muted hover:text-graphite transition">
            <ArrowLeft className="w-4 h-4" /> Back to Account
          </Link>
          <div className="flex items-center gap-1.5 text-xs text-muted">
            <Lock className="w-3.5 h-3.5" /> Secure Checkout
          </div>
        </nav>
      </header>

      <div className="bg-amber-50 border-b border-amber-200">
        <div className="max-w-5xl mx-auto px-6 py-2.5 flex items-center gap-2 text-xs text-amber-700">
          <FlaskConical className="w-3.5 h-3.5 shrink-0" />
          Test mode — no live payment gateway is connected yet, so no real charge is made. This records your submission the same way a real payment would.
        </div>
      </div>

      <main className="max-w-5xl mx-auto px-6 py-10 lg:py-14 grid lg:grid-cols-[1fr_360px] gap-8">
        {/* Payment form */}
        <div>
          <p className="font-[family-name:var(--font-data)] text-xs tracking-[0.2em] text-accent font-semibold mb-3">UPGRADE TO {planLabel.toUpperCase()}</p>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold text-graphite mb-8">Choose a payment method</h1>

          {/* Method selector */}
          <div className="grid sm:grid-cols-3 gap-3 mb-6">
            <button
              type="button"
              onClick={() => setMethod('local')}
              className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition ${method === 'local' ? 'border-graphite bg-white' : 'border-line bg-white hover:border-graphite/30'}`}
            >
              <Smartphone className="w-5 h-5 text-graphite" />
              <span className="text-sm font-medium text-graphite">Mobile Wallet</span>
              <span className="text-[11px] text-muted">Easypaisa / JazzCash</span>
            </button>
            <button
              type="button"
              onClick={() => setMethod('card')}
              className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition ${method === 'card' ? 'border-graphite bg-white' : 'border-line bg-white hover:border-graphite/30'}`}
            >
              <div className="flex items-center gap-1">
                <MastercardMark className="w-6 h-4" />
                <VisaMark className="h-3.5" />
              </div>
              <span className="text-sm font-medium text-graphite">Card</span>
              <span className="text-[11px] text-muted">Visa · Mastercard</span>
            </button>
            <button
              type="button"
              onClick={() => setMethod('bank')}
              className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition ${method === 'bank' ? 'border-graphite bg-white' : 'border-line bg-white hover:border-graphite/30'}`}
            >
              <Building2 className="w-5 h-5 text-graphite" />
              <span className="text-sm font-medium text-graphite">Bank Transfer</span>
              <span className="text-[11px] text-muted">Raast / IBFT, manual</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="bg-white border border-line rounded-2xl p-6" noValidate>
            {method === 'local' && (
              <>
                <p className="text-sm font-medium text-graphite mb-3">Select provider</p>
                <div className="grid grid-cols-2 gap-3 mb-6">
                  <button
                    type="button"
                    onClick={() => setLocalProvider('easypaisa')}
                    className={`flex items-center gap-3 p-3.5 rounded-xl border-2 transition ${localProvider === 'easypaisa' ? 'border-emerald-500 bg-emerald-50' : 'border-line hover:border-graphite/30'}`}
                  >
                    <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center flex-shrink-0">
                      <div className="w-2.5 h-2.5 rounded-full bg-[#00A651]" />
                    </div>
                    <div className="text-left">
                      <EasypaisaMark />
                      <p className="text-[11px] text-muted mt-0.5">Mobile wallet</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLocalProvider('jazzcash')}
                    className={`flex items-center gap-3 p-3.5 rounded-xl border-2 transition ${localProvider === 'jazzcash' ? 'border-red-500 bg-red-50' : 'border-line hover:border-graphite/30'}`}
                  >
                    <div className="w-9 h-9 rounded-lg bg-red-50 border border-red-200 flex items-center justify-center flex-shrink-0">
                      <div className="w-2.5 h-2.5 rounded-full bg-[#ED1C24]" />
                    </div>
                    <div className="text-left">
                      <JazzCashMark />
                      <p className="text-[11px] text-muted mt-0.5">Mobile wallet</p>
                    </div>
                  </button>
                </div>
                <label className="font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted block mb-1.5">MOBILE NUMBER</label>
                <input
                  required type="tel" inputMode="numeric" placeholder="03XX XXXXXXX" value={phone}
                  onChange={(e) => setPhone(formatPakistaniPhone(e.target.value))}
                  className={`w-full px-3.5 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 transition mb-1 ${
                    touched && !phoneValid ? 'border-red-400 focus:ring-red-100' : 'border-line focus:ring-accent/30 focus:border-accent'
                  }`}
                />
                {touched && !phoneValid ? (
                  <p className="text-xs text-red-500">Enter an 11-digit number starting with 03 (e.g. 0312 3456789).</p>
                ) : (
                  <p className="text-xs text-muted">You&apos;ll receive a payment prompt on this number to confirm.</p>
                )}
              </>
            )}

            {method === 'card' && (
              <>
                <div className="flex items-center justify-between mb-4">
                  <p className="text-xs text-muted">Works with any Visa or Mastercard debit/credit card — including NayaPay and SadaPay debit cards.</p>
                  <div className="flex items-center gap-2 shrink-0 ml-3">
                    <MastercardMark className="w-8 h-5" />
                    <VisaMark className="h-4" />
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-4 mb-1">
                  <div className="sm:col-span-2">
                    <label className="font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted block mb-1.5">CARD NUMBER</label>
                    <input
                      required inputMode="numeric" value={cardNumber} onChange={(e) => setCardNumber(formatCardNumber(e.target.value))} placeholder="4242 4242 4242 4242"
                      className={`w-full px-3.5 py-2.5 border rounded-lg text-sm font-[family-name:var(--font-data)] focus:outline-none focus:ring-2 transition ${
                        touched && !cardNumberValid ? 'border-red-400 focus:ring-red-100' : 'border-line focus:ring-accent/30 focus:border-accent'
                      }`}
                    />
                    {touched && !cardNumberValid && <p className="text-xs text-red-500 mt-1">Enter a valid 16-digit card number.</p>}
                  </div>
                  <div className="sm:col-span-2">
                    <label className="font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted block mb-1.5">NAME ON CARD</label>
                    <input
                      required value={cardName} onChange={(e) => setCardName(e.target.value)} placeholder="Full name"
                      className={`w-full px-3.5 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 transition ${
                        touched && !cardName.trim() ? 'border-red-400 focus:ring-red-100' : 'border-line focus:ring-accent/30 focus:border-accent'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted block mb-1.5">EXPIRY</label>
                    <input
                      required inputMode="numeric" value={expiry} onChange={(e) => setExpiry(formatExpiry(e.target.value))} placeholder="MM/YY"
                      className={`w-full px-3.5 py-2.5 border rounded-lg text-sm font-[family-name:var(--font-data)] focus:outline-none focus:ring-2 transition ${
                        touched && !expiryValid ? 'border-red-400 focus:ring-red-100' : 'border-line focus:ring-accent/30 focus:border-accent'
                      }`}
                    />
                    {touched && !expiryValid && <p className="text-xs text-red-500 mt-1">Enter a valid, unexpired MM/YY.</p>}
                  </div>
                  <div>
                    <label className="font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted block mb-1.5">CVV</label>
                    <input
                      required inputMode="numeric" value={cvv} onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))} placeholder="•••" maxLength={4}
                      className={`w-full px-3.5 py-2.5 border rounded-lg text-sm font-[family-name:var(--font-data)] focus:outline-none focus:ring-2 transition ${
                        touched && !cvvValid ? 'border-red-400 focus:ring-red-100' : 'border-line focus:ring-accent/30 focus:border-accent'
                      }`}
                    />
                  </div>
                </div>
              </>
            )}

            {method === 'bank' && (
              <>
                <div className="bg-cloud rounded-xl p-4 mb-6">
                  <p className="text-xs font-semibold text-muted tracking-wide mb-3">TRANSFER TO</p>
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between"><span className="text-muted">Bank Name</span><span className="text-graphite font-medium">United Bank Limited (UBL)</span></div>
                    <div className="flex justify-between"><span className="text-muted">Account Title</span><span className="text-graphite font-medium">Muhammad Adnan</span></div>
                    <div className="flex justify-between"><span className="text-muted">Account Number</span><span className="text-graphite font-medium font-[family-name:var(--font-data)]">0346296725513</span></div>
                    <div className="flex justify-between"><span className="text-muted">IBAN</span><span className="text-graphite font-medium font-[family-name:var(--font-data)]">PK12UNIL0109000296725513</span></div>
                  </div>
                </div>
                <p className="text-sm text-muted mb-4">After transferring (bank IBFT or Raast), enter your details below — our team verifies manually within 24 hours.</p>
                <div className="grid sm:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted block mb-1.5">SENDER NAME</label>
                    <input
                      required value={senderName} onChange={(e) => setSenderName(e.target.value)} placeholder="As it appears on your bank account"
                      className={`w-full px-3.5 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 transition ${
                        touched && !senderName.trim() ? 'border-red-400 focus:ring-red-100' : 'border-line focus:ring-accent/30 focus:border-accent'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted block mb-1.5">TRANSACTION REFERENCE</label>
                    <input
                      required value={txnRef} onChange={(e) => setTxnRef(e.target.value)} placeholder="From your bank receipt"
                      className={`w-full px-3.5 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 transition ${
                        touched && !txnRef.trim() ? 'border-red-400 focus:ring-red-100' : 'border-line focus:ring-accent/30 focus:border-accent'
                      }`}
                    />
                  </div>
                </div>
                <label className="inline-flex items-center gap-2 px-4 py-2.5 border border-dashed border-line rounded-xl text-sm text-muted hover:bg-cloud transition cursor-pointer w-full justify-center">
                  <Upload className="w-4 h-4" /> Upload receipt (optional)
                  <input type="file" accept="image/*,.pdf" className="hidden" />
                </label>
              </>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-6 py-3.5 bg-graphite text-white rounded-xl font-medium hover:bg-accent transition disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
              {submitting ? 'Processing…' : method === 'bank' ? 'Submit for Verification' : `Pay ${planPrice}`}
            </button>
          </form>
        </div>

        {/* Order summary */}
        <div className="lg:sticky lg:top-10 self-start">
          <div className="bg-white border border-line rounded-2xl p-6">
            <p className="text-xs font-semibold text-muted tracking-wide mb-4">ORDER SUMMARY</p>
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm text-graphite font-medium">ResumeGenius {planLabel}</span>
              <span className="text-sm text-graphite font-medium">{planPrice}</span>
            </div>
            <p className="text-xs text-muted mb-4">Billed {BILLING_PERIOD} · cancel anytime</p>
            <div className="h-px bg-line my-4" />
            <div className="flex items-center justify-between mb-6">
              <span className="text-sm font-semibold text-graphite">Total</span>
              <span className="text-lg font-semibold text-graphite font-[family-name:var(--font-display)]">{planPrice}</span>
            </div>
            <p className="text-xs text-muted mb-1">{user.name} · {user.email}</p>
            <div className="flex items-center gap-1.5 text-xs text-muted mt-4 pt-4 border-t border-line">
              <ShieldCheck className="w-3.5 h-3.5 text-accent" /> Your payment details are never stored on our servers
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
