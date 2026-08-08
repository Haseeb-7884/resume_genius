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
  const session = getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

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

  await dbConnect();
  const payment = tracker
    ? await Payment.findOne({ gatewayReference: tracker })
    : await Payment.findById(paymentId);
  if (!payment) return NextResponse.json({ error: 'Payment not found' }, { status: 404 });
  if (payment.userId !== session.userId) return NextResponse.json({ error: 'Not authorized' }, { status: 403 });

  return NextResponse.json({ status: payment.status, plan: payment.plan, reference: payment.reference });
}
