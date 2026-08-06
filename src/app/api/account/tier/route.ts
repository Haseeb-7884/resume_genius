import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, SESSION_COOKIE } from '@/lib/auth';
import dbConnect from '@/lib/mongodb';
import User, { UserTier } from '@/models/User';
import { CREDIT_GRANT_BY_TIER } from '@/lib/ai/credits';

// TEMPORARY: lets a logged-in user flip their own tier with no payment
// behind it. This exists only because billing isn't built yet — once real
// checkout exists, this route should be replaced by a webhook-driven
// update, not something the user can call directly.
export async function PATCH(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  const payload = verifyToken(token);
  if (!payload) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const { tier } = await req.json();
  if (tier !== 'free' && tier !== 'premium') {
    return NextResponse.json({ error: 'tier must be "free" or "premium"' }, { status: 400 });
  }

  await dbConnect();
  // Tier-based AI credit allowance moves with the tier here too, since
  // this endpoint already fully controls what tier grants (templates, PDF
  // export, Build with Profile) — it'll need revisiting the moment this
  // temporary self-service route is replaced by real billing.
  const user = await User.findByIdAndUpdate(
    payload.userId,
    { tier, 'aiCredits.remaining': CREDIT_GRANT_BY_TIER[tier as UserTier] },
    { new: true }
  ).select('tier aiCredits');
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  return NextResponse.json({ tier: user.tier, aiCredits: user.aiCredits });
}