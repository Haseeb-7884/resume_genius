import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Payment from '@/models/Payment';
import { getSessionFromRequest } from '@/lib/auth';

// Read-only, purely reports whatever's already in our own DB — deliberately
// does NOT call out to Safepay or touch Payment/User state itself. The
// webhook (/api/payments/safepay/webhook) is the only place that happens;
// this route just lets the return page poll for that having landed yet,
// without duplicating the same business logic in two places.
export async function GET(req: NextRequest) {
  // `tracker` is the primary lookup key now — it's what Safepay's redirect
  // reliably appends on its own (see create-session's comment on why a
  // custom `?payment=` query param isn't used). `payment` is kept as a
  // fallback for any other caller that might still pass our own id
  // directly, but isn't relied on for the Safepay return flow anymore.
  const tracker = req.nextUrl.searchParams.get('tracker');
  const paymentId = req.nextUrl.searchParams.get('payment');
  if (!tracker && !paymentId) {
    return NextResponse.json({ error: 'Missing payment reference' }, { status: 400 });
  }

  // The `tracker` path is deliberately unauthenticated: it's a high-entropy,
  // Safepay-generated value that only the shopper who was just redirected
  // through checkout (and Safepay itself) would ever know, so possession of
  // it is its own proof of ownership — the same pattern Stripe's checkout
  // return pages use with `session_id`. This also makes the confirmation
  // page work regardless of whether the session cookie survives the
  // redirect chain back from Safepay's domain, which browser-specific
  // cookie/tracking-prevention behavior can't always be relied on for.
  //
  // The `payment`-id fallback is a more guessable, sequential-ish Mongo id,
  // so that path stays behind auth + an ownership check.
  await dbConnect();

  if (tracker) {
    const payment = await Payment.findOne({ gatewayReference: tracker });
    if (!payment) return NextResponse.json({ error: 'Payment not found' }, { status: 404 });
    return NextResponse.json({ status: payment.status, plan: payment.plan, reference: payment.reference });
  }

  const session = getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const payment = await Payment.findById(paymentId);
  if (!payment) return NextResponse.json({ error: 'Payment not found' }, { status: 404 });
  if (payment.userId !== session.userId) return NextResponse.json({ error: 'Not authorized' }, { status: 403 });

  return NextResponse.json({ status: payment.status, plan: payment.plan, reference: payment.reference });
}
