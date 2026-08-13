import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Payment from '@/models/Payment';
import { getSessionFromRequest } from '@/lib/auth';
import { fetchSafepayTracker, captureSafepayPayment, interpretTrackerState, SafepayNotConfiguredError, SafepayTrackerFetchError } from '@/lib/safepay';
import { markSafepayPaymentCompleted, markSafepayPaymentFailed } from '@/lib/paymentFulfillment';

// Mostly reports whatever's already in our own DB, which the webhook
// (/api/payments/safepay/webhook) is the primary place that gets updated.
// But while a payment is still 'pending' here, this route also falls back
// to asking Safepay directly for the tracker's live state — see the
// fetchSafepayTracker comment for why that's safe to trust. This is what
// keeps the return page from hanging on "Confirming your payment…" forever
// if the webhook is slow, or simply hasn't been registered in the Safepay
// dashboard yet (a very easy step to miss on a first integration, and this
// route would otherwise have no way to tell the difference between "not
// paid yet" and "paid, but nothing told us").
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

    // Surfaced whenever the outcome is still 'pending' after this fallback
    // runs — not just on a hard error — so anyone inspecting the network
    // tab (or querying this endpoint directly) can see exactly which raw
    // tracker state Safepay is reporting and whether a capture attempt was
    // made, instead of an opaque "still pending" with no trail. This is
    // what tells us apart "checkout genuinely isn't finished yet"
    // (TRACKER_STARTED) from "stuck needing capture" (TRACKER_AUTHORIZED,
    // capture attempted but didn't resolve it) from "old code still
    // deployed" (this field wouldn't exist in the response at all). None of
    // this is sensitive — it's Safepay's own state for a request made with
    // our own key, never anything sent back the other way.
    let debug: { state?: string; captureAttempted?: boolean; captureError?: string; fetchError?: { status: number; body: string } } | undefined;

    if (payment.status === 'pending' || payment.status === 'awaiting_verification') {
      try {
        let result = await fetchSafepayTracker(tracker);
        let captureAttempted = false;
        let captureError: string | undefined;

        // CyberSource cards can land in TRACKER_AUTHORIZED and stall there —
        // the shopper's card was charged (funds authorized/held) but the
        // capture step that's supposed to happen "immediately after
        // authorization" per Safepay's docs never completed, so the tracker
        // never reaches TRACKER_ENDED on its own and this poll would loop
        // forever. This is the documented recovery: explicitly capture it,
        // then re-read whatever state that leaves the tracker in. See the
        // comment on captureSafepayPayment in @/lib/safepay for the docs
        // this is based on.
        if (result.tracker?.state === 'TRACKER_AUTHORIZED') {
          captureAttempted = true;
          try {
            result = await captureSafepayPayment(tracker);
          } catch (captureErr) {
            console.error(`Safepay capture failed for ${tracker}:`, captureErr);
            captureError = captureErr instanceof Error ? captureErr.message.slice(0, 300) : String(captureErr);
            // Fall through and interpret the pre-capture result below —
            // still correctly reads as 'pending' rather than throwing the
            // shopper into an error state over a recoverable hiccup.
          }
        }

        const outcome = interpretTrackerState(result.tracker?.state);
        if (outcome === 'completed') {
          await markSafepayPaymentCompleted(payment, result, 'status-poll');
        } else if (outcome === 'failed') {
          await markSafepayPaymentFailed(payment, result, 'status-poll');
        } else {
          debug = { state: result.tracker?.state, captureAttempted, ...(captureError ? { captureError } : {}) };
        }
      } catch (err) {
        // Don't fail the poll over this — worst case the shopper keeps
        // seeing "Confirming your payment…" until the webhook lands (if
        // configured) or the poll times out and points them to /account.
        if (!(err instanceof SafepayNotConfiguredError)) {
          console.error(`Safepay tracker fetch failed for ${tracker}:`, err);
          if (err instanceof SafepayTrackerFetchError) {
            debug = { fetchError: { status: err.status, body: err.body.slice(0, 300) } };
          }
        }
      }
    }

    return NextResponse.json({ status: payment.status, plan: payment.plan, reference: payment.reference, ...(debug ? { debug } : {}) });
  }

  const session = getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const payment = await Payment.findById(paymentId);
  if (!payment) return NextResponse.json({ error: 'Payment not found' }, { status: 404 });
  if (payment.userId !== session.userId) return NextResponse.json({ error: 'Not authorized' }, { status: 403 });

  return NextResponse.json({ status: payment.status, plan: payment.plan, reference: payment.reference });
}
