import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Payment from '@/models/Payment';
import { getSessionFromRequest } from '@/lib/auth';
import { STANDARD_PRICE_PKR, PREMIUM_PRICE_PKR } from '@/lib/pricing';

export async function POST(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const body = await req.json();
  const { method, details, plan } = body as { method: string; details: Record<string, unknown>; plan?: string };

  // 'card' is deliberately excluded here — it now goes through the real
  // Safepay integration (/api/payments/safepay/create-session), never
  // through this simulated route. Rejecting it here (rather than silently
  // still accepting it) closes off a bypass where someone could POST
  // method: 'card' directly to this endpoint and get a fake "pending"
  // payment without ever actually going through the real gateway.
  const validMethods = ['easypaisa', 'jazzcash', 'bank_transfer'];
  if (!validMethods.includes(method)) {
    return NextResponse.json({ error: 'Invalid payment method — card payments now go through /api/payments/safepay/create-session.' }, { status: 400 });
  }

  const selectedPlan = plan === 'standard' ? 'standard' : 'premium';
  const amount = selectedPlan === 'standard' ? STANDARD_PRICE_PKR : PREMIUM_PRICE_PKR;

  await dbConnect();

  // ── Remaining simulated methods — still no live gateway wired up ──
  //
  // easypaisa / jazzcash (local mobile wallets): each has its own merchant
  // API (Easypaisa Open API / JazzCash Mobile Account API) requiring a
  // merchant agreement directly with them. Not yet wired up.
  //
  // bank_transfer: no live API exists for this method — it will always
  // stay manual. This just records the submission for an admin to
  // verify against the actual bank statement, then approve by hand.
  //
  // card is no longer handled here at all — see /api/payments/safepay/
  // create-session and src/lib/safepay.ts for the real, live integration.
  // That route's webhook is what actually flips a card Payment to
  // 'completed' and upgrades the user's tier — never anything client-side.
  //
  // Once easypaisa/jazzcash get a real gateway, follow the same pattern:
  // gateway confirms success (webhook, ideally, not just a sync response)
  // → Payment.status = 'completed' → User.tier = plan, all server-side.

  const status = method === 'bank_transfer' ? 'awaiting_verification' : 'pending';

  const payment = await Payment.create({
    userId: session.userId,
    plan: selectedPlan,
    method,
    amount,
    currency: 'PKR',
    status,
    reference: `RG-${Date.now()}`,
    metadata: details,
  });

  return NextResponse.json({ payment: { id: payment._id, status: payment.status, reference: payment.reference } });
}