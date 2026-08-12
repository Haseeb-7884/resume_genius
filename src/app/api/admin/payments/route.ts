import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Payment from '@/models/Payment';
import User from '@/models/User';
import { requireAdmin } from '@/lib/adminGuard';

// Admin-only. Lists every payment attempt across every method — card
// (real, Safepay-backed) included for visibility/audit, even though only
// Easypaisa/JazzCash/Bank Transfer ever need a manual approve/reject from
// this page (see PATCH /api/admin/payments/[id]). Capped at the 300 most
// recent; this is a review queue, not a full ledger export.
export async function GET(req: NextRequest) {
  const check = await requireAdmin(req);
  if (check.error) return check.error;

  await dbConnect();
  const payments = await Payment.find({}).sort({ createdAt: -1 }).limit(300);

  const userIds = [...new Set(payments.map((p) => p.userId))];
  const users = await User.find({ _id: { $in: userIds } }, 'name email');
  const userMap = new Map(users.map((u) => [String(u._id), { name: u.name, email: u.email }]));

  return NextResponse.json({
    payments: payments.map((p) => ({
      id: String(p._id),
      userId: p.userId,
      user: userMap.get(String(p.userId)) || null,
      plan: p.plan,
      method: p.method,
      amount: p.amount,
      currency: p.currency,
      status: p.status,
      reference: p.reference,
      gatewayReference: p.gatewayReference || null,
      metadata: p.metadata || {},
      createdAt: p.createdAt,
    })),
  });
}
