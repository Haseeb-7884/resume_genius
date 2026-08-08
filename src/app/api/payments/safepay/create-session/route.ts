import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Payment from '@/models/Payment';
import { getSessionFromRequest } from '@/lib/auth';
import { STANDARD_PRICE_PKR, PREMIUM_PRICE_PKR } from '@/lib/pricing';
import { createSafepayCheckout, SafepayNotConfiguredError } from '@/lib/safepay';

// Authenticated — payment initiation is always tied to a real, logged-in
// session (never trust a plan/amount passed from the client beyond which
// of the two fixed plans they picked; the actual PKR amount is looked up
// server-side from src/lib/pricing.ts, same as every other checkout path).
export async function POST(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const plan = body?.plan === 'standard' ? 'standard' : 'premium';
  const amountPkr = plan === 'standard' ? STANDARD_PRICE_PKR : PREMIUM_PRICE_PKR;

  await dbConnect();

  // Created up front, in 'pending' state, so we have our own _id to hand
  // Safepay as the order reference before the redirect even happens — the
  // webhook (the actual source of truth) will look this record up again by
  // gatewayReference once payment completes, independent of whether the
  // shopper ever makes it back to our return URL at all.
  const payment = await Payment.create({
    userId: session.userId,
    plan,
    method: 'card',
    amount: amountPkr,
    currency: 'PKR',
    status: 'pending',
    reference: `RG-${Date.now()}`,
  });

  const origin = req.nextUrl.origin;

  try {
    const { checkoutUrl, tracker } = await createSafepayCheckout({
      amountPkr,
      orderId: String(payment._id),
      // Deliberately no query string of our own here — Safepay appends its
      // own `?tracker=...` to this URL, and observed behavior is that it
      // does so with a literal `?` regardless of whether one already
      // exists, which would garble a `?payment=<id>` param we tried to add
      // ourselves (producing `...callback?payment=xxx?tracker=yyy`, where
      // everything after the first `?` — including the second literal `?`
      // — is read as one payment value). The callback page looks the
      // Payment up by `tracker` instead, which Safepay's docs guarantee is
      // always appended cleanly to a bare URL.
      redirectUrl: `${origin}/checkout/callback`,
      cancelUrl: `${origin}/checkout?plan=${plan}&canceled=1`,
    });

    payment.gatewayReference = tracker;
    await payment.save();

    return NextResponse.json({ checkoutUrl });
  } catch (err) {
    payment.status = 'failed';
    await payment.save();

    if (err instanceof SafepayNotConfiguredError) {
      return NextResponse.json({ error: 'Card payments are not configured yet.', code: 'SAFEPAY_NOT_CONFIGURED' }, { status: 503 });
    }
    console.error('Safepay session creation error:', err);
    return NextResponse.json({ error: 'Could not start the payment — please try again.' }, { status: 500 });
  }
}
