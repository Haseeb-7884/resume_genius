import crypto from 'crypto';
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

// Used by the return page as an immediate, user-facing status check —
// the webhook (verifySafepayWebhookSignature below) remains the actual
// source of truth for marking a Payment completed, since this fetch can
// theoretically be raced or hit a stale read; never skip the webhook path
// in favor of trusting this alone for anything state-changing.
export async function fetchSafepayTracker(tracker: string): Promise<unknown> {
  const safepay = getClient();
  const res = await safepay.reporter.payments.fetch(tracker);
  return res?.data;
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
