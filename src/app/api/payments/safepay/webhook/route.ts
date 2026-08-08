import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Payment from '@/models/Payment';
import User, { UserTier } from '@/models/User';
import { CREDIT_GRANT_BY_TIER } from '@/lib/ai/credits';
import { verifySafepayWebhookSignature, SafepayNotConfiguredError } from '@/lib/safepay';

// Public route — Safepay calls this directly, no session involved. This is
// the ONLY place a card Payment is ever marked 'completed' and a user's
// tier actually upgraded; the /checkout/callback return page is purely
// informational for the shopper and never itself grants anything, since a
// client-side redirect proves nothing (anyone could visit that URL without
// having paid). Everything here is authenticated instead by the HMAC
// signature Safepay signs the request body with.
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
    // same tracker (e.g. retries). Only apply the upgrade once.
    if (payment.status !== 'completed') {
      payment.status = 'completed';
      payment.metadata = { ...payment.metadata, safepayEvent: event.data };
      await payment.save();

      const tier = payment.plan as UserTier;
      await User.findByIdAndUpdate(payment.userId, {
        tier,
        'aiCredits.remaining': CREDIT_GRANT_BY_TIER[tier],
      });
    }
  } else if (event.type === 'payment.failed') {
    if (payment.status !== 'completed') {
      payment.status = 'failed';
      payment.metadata = { ...payment.metadata, safepayEvent: event.data };
      await payment.save();
    }
  }
  // Any other event type (refund, void, subscription events, future types
  // we don't handle yet): acknowledge and do nothing, per Safepay's own
  // guidance to expect event types beyond what's currently documented.

  return NextResponse.json({ received: true });
}
