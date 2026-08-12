import crypto from 'crypto';
import axios from 'axios';
import Safepay from '@sfpy/node-core';

// Server-only wrapper around Safepay's hosted "Express Checkout" flow —
// https://safepay-docs.netlify.app/build-your-integration/express-checkout.
// Card details are entered on Safepay's own hosted page, never on ours —
// this app only ever sees a `tracker` token, which is what keeps it out of
// PCI DSS scope entirely.
//
// Verified against the real @sfpy/node-core@0.3.5 type definitions in
// node_modules (not just the prose docs, which describe a slightly
// different method shape — `checkout.createCheckoutUrl` /
// `client.passport.create` here, vs. `checkouts.payment.create` /
// `auth.passport.create` in the docs' code samples). The three-step flow
// itself (session → passport token → checkout URL) matches the docs.

export class SafepayNotConfiguredError extends Error {
  constructor() {
    super('SAFEPAY_NOT_CONFIGURED');
    this.name = 'SafepayNotConfiguredError';
  }
}

export type SafepayEnv = 'sandbox' | 'production';

const SAFEPAY_ENV: SafepayEnv = process.env.SAFEPAY_ENV === 'production' ? 'production' : 'sandbox';
const SAFEPAY_HOST = SAFEPAY_ENV === 'production' ? 'https://api.getsafepay.com' : 'https://sandbox.api.getsafepay.com';
// "Public API Key" from Developers → API — identifies the merchant account,
// safe to reference server-side (still never sent to the browser directly).
const SAFEPAY_API_KEY = process.env.SAFEPAY_API_KEY || '';
// "Private API Secret Key" from the same page — authenticates requests.
// Server-only, must never be exposed to the client.
const SAFEPAY_SECRET_KEY = process.env.SAFEPAY_SECRET_KEY || '';
// Separate "Webhook Secret Key" from Developers → Endpoints — used only to
// verify incoming webhook signatures, not for making requests.
const SAFEPAY_WEBHOOK_SECRET = process.env.SAFEPAY_WEBHOOK_SECRET || '';
// CYBERSOURCE is the processor every Safepay doc example uses; MPGS is the
// only other documented option. Overridable via env if the account is set
// up differently.
const SAFEPAY_INTENT = process.env.SAFEPAY_INTENT || 'CYBERSOURCE';

export const SAFEPAY_CONFIGURED = Boolean(SAFEPAY_API_KEY && SAFEPAY_SECRET_KEY);
export const SAFEPAY_WEBHOOKS_CONFIGURED = Boolean(SAFEPAY_WEBHOOK_SECRET);

let client: Safepay | null = null;
function getClient(): Safepay {
  if (!SAFEPAY_CONFIGURED) throw new SafepayNotConfiguredError();
  if (!client) {
    client = new Safepay(SAFEPAY_SECRET_KEY, { authType: 'secret', host: SAFEPAY_HOST });
  }
  return client;
}

// PKR's lowest denomination is paisa (1 PKR = 100 paisa) — same "multiply
// by 100" rule the docs use for USD cents.
export function toSafepaySubunits(pkrAmount: number): number {
  return Math.round(pkrAmount * 100);
}

export interface CreateCheckoutParams {
  amountPkr: number;
  orderId: string; // our own Payment _id — round-trips through metadata AND the checkout URL's order_id so webhooks and the return redirect can both be matched back to it
  redirectUrl: string;
  cancelUrl: string;
}

export interface CreateCheckoutResult {
  checkoutUrl: string;
  tracker: string;
}

export async function createSafepayCheckout(params: CreateCheckoutParams): Promise<CreateCheckoutResult> {
  const safepay = getClient();

  // Step 1 — create the payment session ("tracker").
  const sessionRes = await safepay.payments.session.setup({
    merchant_api_key: SAFEPAY_API_KEY,
    intent: SAFEPAY_INTENT,
    mode: 'payment',
    entry_mode: 'raw',
    currency: 'PKR',
    amount: toSafepaySubunits(params.amountPkr),
    metadata: { order_id: params.orderId },
  });
  const tracker: string | undefined = sessionRes?.data?.tracker?.token;
  if (!tracker) {
    throw new Error('Safepay did not return a tracker token for this session.');
  }

  // Step 2 — short-lived client auth token for the checkout page itself.
  const passportRes = await safepay.client.passport.create();
  const tbt: string | undefined = passportRes?.data;
  if (!tbt) {
    throw new Error('Safepay did not return an authentication token for this session.');
  }

  // Step 3 — the hosted Checkout URL the shopper actually gets redirected to.
  const checkoutUrl = safepay.checkout.createCheckoutUrl({
    env: SAFEPAY_ENV,
    tbt,
    tracker,
    source: 'hosted',
    order_id: params.orderId,
    redirect_url: params.redirectUrl,
    cancel_url: params.cancelUrl,
  });

  return { checkoutUrl, tracker };
}

export interface SafepayTrackerFetchResult {
  tracker?: {
    token?: string;
    state?: string;
    [key: string]: unknown;
  };
  action?: unknown;
}

export class SafepayTrackerFetchError extends Error {
  constructor(public status: number, public body: string) {
    super(`Safepay tracker fetch failed with status ${status}: ${body.slice(0, 500)}`);
    this.name = 'SafepayTrackerFetchError';
  }
}

// Used by the return page's status poll as a fallback, synchronous check —
// this is Safepay's own documented way to "show the result of the payment
// session" (see the Express Checkout guide's "Get the outcome" step), and
// is queried with our own secret key server-side, so it's just as
// trustworthy as the webhook's HMAC signature. It's a fallback rather than
// the primary path only because the webhook is what also drives async
// order-management updates unprompted by the shopper's browser (refunds,
// disputes, etc.) — see /api/payments/safepay/webhook.
//
// Deliberately calls Safepay's REST endpoint directly with axios, rather
// than going through `@sfpy/node-core`'s `reporter.payments.fetch()` (which
// has a real bug — see git history) or the platform's native `fetch()`
// (which, in production testing against Netlify's serverless environment,
// showed wildly inconsistent latency up to ~10s and never surfaced a
// result, vs. axios which is what the rest of this file already uses
// successfully for session.setup/passport.create against this exact host).
// axios is the proven-reliable transport here, so this stays consistent
// with it rather than introducing a second HTTP client with different
// networking behavior for just this one call.
export async function fetchSafepayTracker(tracker: string): Promise<SafepayTrackerFetchResult> {
  if (!SAFEPAY_CONFIGURED) throw new SafepayNotConfiguredError();

  try {
    const res = await axios.get(`${SAFEPAY_HOST}/reporter/api/v1/payments/${encodeURIComponent(tracker)}`, {
      timeout: 8000,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'x-sfpy-merchant-secret': SAFEPAY_SECRET_KEY,
      },
      validateStatus: () => true, // handle non-2xx ourselves below, never throw here
    });

    if (res.status >= 400) {
      const bodyText = typeof res.data === 'string' ? res.data : JSON.stringify(res.data);
      throw new SafepayTrackerFetchError(res.status, bodyText);
    }

    return (res.data?.data ?? {}) as SafepayTrackerFetchResult;
  } catch (err) {
    if (err instanceof SafepayTrackerFetchError) throw err;
    // Network-level failure (timeout, DNS, connection refused, etc.) —
    // axios throws for these since validateStatus only covers HTTP
    // responses that actually came back. Wrap with status 0 so callers can
    // still tell this apart from a real HTTP error.
    const message = err instanceof Error ? err.message : String(err);
    throw new SafepayTrackerFetchError(0, message);
  }
}

// CyberSource card payments progress through an explicit action chain
// (see the "Payment actions" docs — PAYER_AUTH_SETUP, GENERATE_CAPTURE_
// CONTEXT, etc.), which Safepay's own hosted checkout page is supposed to
// drive to completion before it redirects back to us. In practice, a
// tracker can come back still sitting in TRACKER_AUTHORIZED — the card was
// authorized (funds held, which is what shows up as "charged" to the
// shopper) but never actually captured, so it never reaches TRACKER_ENDED
// on its own. Per the docs, capture is supposed to happen automatically
// "immediately after authorization" by default, but this call is the
// documented recovery path for exactly this stuck state: POST an empty
// body to /order/payments/v3/{tracker} to explicitly capture it.
export async function captureSafepayPayment(tracker: string): Promise<SafepayTrackerFetchResult> {
  if (!SAFEPAY_CONFIGURED) throw new SafepayNotConfiguredError();

  try {
    const res = await axios.post(
      `${SAFEPAY_HOST}/order/payments/v3/${encodeURIComponent(tracker)}`,
      {},
      {
        timeout: 8000,
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'x-sfpy-merchant-secret': SAFEPAY_SECRET_KEY,
        },
        validateStatus: () => true,
      },
    );

    if (res.status >= 400) {
      const bodyText = typeof res.data === 'string' ? res.data : JSON.stringify(res.data);
      throw new SafepayTrackerFetchError(res.status, bodyText);
    }

    return (res.data?.data ?? {}) as SafepayTrackerFetchResult;
  } catch (err) {
    if (err instanceof SafepayTrackerFetchError) throw err;
    const message = err instanceof Error ? err.message : String(err);
    throw new SafepayTrackerFetchError(0, message);
  }
}

// Maps a tracker's `state` (see Safepay's Tracker states docs) to the three
// outcomes callers here care about. Only TRACKER_ENDED means the payment
// actually went through; TRACKER_CANCELLED/TRACKER_EXPIRED are the two
// terminal "no money moved" states reachable right after a checkout
// attempt. Everything else (TRACKER_STARTED/AUTHORIZED/ENROLLED, and the
// post-completion states like REFUNDED/DISPUTED/VOIDED/REVERSED) is treated
// as "not resolved yet" — this helper is only ever consulted moments after
// checkout, so refund/dispute/void handling stays the webhook's job.
export function interpretTrackerState(state: string | undefined): 'completed' | 'failed' | 'pending' {
  if (state === 'TRACKER_ENDED') return 'completed';
  if (state === 'TRACKER_CANCELLED' || state === 'TRACKER_EXPIRED') return 'failed';
  return 'pending';
}

// The SDK's installed version doesn't expose a constructEvent helper, so
// this follows Safepay's own documented "verify using your own solution"
// steps exactly: HMAC-SHA512 of the raw request body, hex-encoded, compared
// against the X-SFPY-SIGNATURE header. Takes the raw body STRING
// specifically (not the parsed/re-serialized JSON) — re-stringifying could
// reorder keys or change whitespace and silently break the signature match.
export function verifySafepayWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
  if (!SAFEPAY_WEBHOOKS_CONFIGURED) throw new SafepayNotConfiguredError();
  if (!signatureHeader) return false;

  const expected = crypto.createHmac('sha512', SAFEPAY_WEBHOOK_SECRET).update(Buffer.from(rawBody)).digest('hex');

  const expectedBuf = Buffer.from(expected, 'hex');
  const actualBuf = Buffer.from(signatureHeader, 'hex');
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export interface SafepayWebhookEvent {
  token: string;
  type: string;
  data: {
    tracker: string;
    state: string;
    amount?: number;
    currency?: string;
    metadata?: Record<string, unknown>;
    [key: string]: unknown;
  };
}
