import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Payment from '@/models/Payment';
import { verifySafepayWebhookSignature, SafepayNotConfiguredError } from '@/lib/safepay';
import { markSafepayPaymentCompleted, markSafepayPaymentFailed } from '@/lib/paymentFulfillment';

// Public route — Safepay calls this directly, no session involved. This is
// the primary place a card Payment is marked 'completed' and a user's tier
// actually upgraded, authenticated by the HMAC signature Safepay signs the
// request body with (never by a client-side redirect, which proves nothing
// on its own — anyone could visit the return URL without having paid).
//
// /api/payments/safepay/status has its own fallback that can also apply
// this via the shared helpers in @/lib/paymentFulfillment — it does so only
// after independently confirming the outcome with Safepay directly (via
// fetchSafepayTracker, using our own secret key), for when this webhook is
// delayed or hasn't been registered on the Safepay account at all. Both
// paths are idempotent against each other.
export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get('x-sfpy-signature');

  let signatureValid: boolean;
  try {
    signatureValid = verifySafepayWebhookSignature(rawBody, signature);
  } catch (err) {
    if (err instanceof SafepayNotConfiguredError) {
      console.error('Safepay webhook received but SAFEPAY_WEBHOOK_SECRET is not set — rejecting.');
      return NextResponse.json({ error: 'Webhook verification not configured' }, { status: 503 });
    }
    throw err;
  }

  if (!signatureValid) {
    console.error('Safepay webhook signature verification failed — request rejected.');
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  let event: { type?: string; data?: { tracker?: string; [key: string]: unknown } };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const tracker = event?.data?.tracker;
  if (!tracker) {
    // Nothing to match against — acknowledge so Safepay doesn't retry
    // forever on an event we structurally can't act on.
    return NextResponse.json({ received: true });
  }

  await dbConnect();
  const payment = await Payment.findOne({ gatewayReference: tracker });
  if (!payment) {
    console.error(`Safepay webhook for unknown tracker ${tracker} — no matching Payment.`);
    return NextResponse.json({ received: true });
  }

  if (event.type === 'payment.succeeded') {
    // Idempotent — Safepay can and does send more than one webhook for the
    // same tracker (e.g. retries), and the status route's own fallback poll
    // (see /api/payments/safepay/status) can also race to call this for the
    // same payment. markSafepayPaymentCompleted only applies the upgrade once.
    await markSafepayPaymentCompleted(payment, event.data, 'webhook');
  } else if (event.type === 'payment.failed') {
    await markSafepayPaymentFailed(payment, event.data, 'webhook');
  }
  // Any other event type (refund, void, subscription events, future types
  // we don't handle yet): acknowledge and do nothing, per Safepay's own
  // guidance to expect event types beyond what's currently documented.

  return NextResponse.json({ received: true });
}
