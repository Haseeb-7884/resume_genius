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

  const validMethods = ['easypaisa', 'jazzcash', 'card', 'bank_transfer'];
  if (!validMethods.includes(method)) {
    return NextResponse.json({ error: 'Invalid payment method' }, { status: 400 });
  }

  const selectedPlan = plan === 'standard' ? 'standard' : 'premium';
  const amount = selectedPlan === 'standard' ? STANDARD_PRICE_PKR : PREMIUM_PRICE_PKR;

  await dbConnect();

  // ── Real gateway integration goes here, once API keys are provided ──
  //
  // easypaisa / jazzcash (local mobile wallets): each has its own merchant
  // API (Easypaisa Open API / JazzCash Mobile Account API) requiring a
  // merchant agreement directly with them.
  //
  // card (Visa/Mastercard, incl. NayaPay & SadaPay debit cards — a card
  // gateway processes by network, not by issuer): candidates researched
  // for Pakistan —
  //   - Safepay (getsafepay.pk): fully self-serve — public API docs, a
  //     free sandbox to build against today, per-transaction pricing, no
  //     setup fee. Merchant onboarding form for going live, ~48h review.
  //   - NayaPay Arc (nayapay.com/business): needs a NayaPay Business
  //     account (currently a waitlist) and, for direct API access, PCI DSS
  //     certification — otherwise you redirect to their hosted Arc
  //     Checkout page instead of embedding a form here at all.
  //   - SadaPay: public merchant/card-acceptance API docs aren't published
  //     the way Safepay's are — worth asking their business/SadaBiz team
  //     directly rather than assuming self-serve access.
  //   const res = await fetch('https://api.<provider>/charges', {
  //     headers: { Authorization: `Bearer ${process.env.CARD_GATEWAY_API_KEY}` },
  //     body: JSON.stringify({ token: details.cardToken, amount }),
  //   });
  //
  // bank_transfer: no live API exists for this method — it will always
  // stay manual. This just records the submission for an admin to
  // verify against the actual bank statement, then approve by hand.
  //
  // Once a gateway confirms success (sync response or async webhook),
  // update the Payment status to 'completed' AND update the User's tier
  // to `plan` in the same place — that's the actual upgrade trigger, not
  // anything on the client. Raw card numbers should never reach this
  // route at all once a real gateway is wired up — the gateway's hosted
  // field/SDK tokenizes the card client-side and this route only ever
  // sees a token, which is also what keeps this app out of PCI DSS scope.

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