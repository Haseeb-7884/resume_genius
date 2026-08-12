import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Payment from '@/models/Payment';
import { requireAdmin } from '@/lib/adminGuard';
import { markPaymentApprovedByAdmin, markPaymentRejectedByAdmin } from '@/lib/paymentFulfillment';

// Only the 3 methods with no real gateway ever need a manual decision here.
// Card payments resolve on their own via Safepay's webhook/capture flow
// (see /api/payments/safepay/webhook and /status) — deliberately not
// approvable from this endpoint, so an admin can never accidentally grant
// a tier upgrade for a card charge that Safepay itself hasn't confirmed.
const MANUALLY_REVIEWABLE_METHODS = ['easypaisa', 'jazzcash', 'bank_transfer'];

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const check = await requireAdmin(req);
  if (check.error) return check.error;

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const action = body.action;
  if (action !== 'approve' && action !== 'reject') {
    return NextResponse.json({ error: 'action must be "approve" or "reject"' }, { status: 400 });
  }

  await dbConnect();
  const payment = await Payment.findById(id);
  if (!payment) return NextResponse.json({ error: 'Payment not found' }, { status: 404 });

  if (!MANUALLY_REVIEWABLE_METHODS.includes(payment.method)) {
    return NextResponse.json(
      { error: 'Only Easypaisa, JazzCash, and Bank Transfer submissions can be approved or rejected here — card payments are confirmed automatically by Safepay.' },
      { status: 400 }
    );
  }
  if (payment.status !== 'pending' && payment.status !== 'awaiting_verification') {
    return NextResponse.json({ error: `This payment is already "${payment.status}" — nothing to change.` }, { status: 409 });
  }

  if (action === 'approve') {
    await markPaymentApprovedByAdmin(payment, check.adminUser.email);
  } else {
    await markPaymentRejectedByAdmin(payment, check.adminUser.email);
  }

  return NextResponse.json({ payment: { id: String(payment._id), status: payment.status } });
}
