import { HydratedDocument } from 'mongoose';
import { IPayment } from '@/models/Payment';
import User, { UserTier } from '@/models/User';
import { CREDIT_GRANT_BY_TIER } from '@/lib/ai/credits';

// Shared, idempotent completion/failure logic for a Safepay-backed Payment.
// Two independent paths can end up calling these for the same payment: the
// webhook (/api/payments/safepay/webhook — the primary, asynchronous path),
// and the return page's own status poll (/api/payments/safepay/status —
// a fallback that asks Safepay directly for the tracker's state when the
// webhook hasn't landed yet, or isn't registered on this Safepay account at
// all). The `payment.status === 'completed'` guard is what makes it safe
// for both to call this on the same payment — whichever gets there first
// applies the upgrade, the other becomes a no-op.
type PaymentDocument = HydratedDocument<IPayment>;

export async function markSafepayPaymentCompleted(
  payment: PaymentDocument,
  eventData: unknown,
  source: 'webhook' | 'status-poll',
): Promise<void> {
  if (payment.status === 'completed') return;

  payment.status = 'completed';
  payment.metadata = { ...payment.metadata, safepayEvent: eventData, confirmedVia: source };
  await payment.save();

  const tier = payment.plan as UserTier;
  await User.findByIdAndUpdate(payment.userId, {
    tier,
    'aiCredits.remaining': CREDIT_GRANT_BY_TIER[tier],
  });
}

export async function markSafepayPaymentFailed(
  payment: PaymentDocument,
  eventData: unknown,
  source: 'webhook' | 'status-poll',
): Promise<void> {
  // Never let a failure signal (e.g. a stale/racing webhook retry, or a
  // status-poll fallback check) downgrade a payment that's already been
  // marked completed by the other path.
  if (payment.status === 'completed') return;

  payment.status = 'failed';
  payment.metadata = { ...payment.metadata, safepayEvent: eventData, confirmedVia: source };
  await payment.save();
}
