import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, SESSION_COOKIE } from '@/lib/auth';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';

export async function GET(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return NextResponse.json({ user: null });

  const payload = verifyToken(token);
  if (!payload) return NextResponse.json({ user: null });

  await dbConnect();
  const user = await User.findById(payload.userId);

  // Suspended accounts are treated as logged out immediately, even with a
  // still-valid 7-day JWT — suspension has to take effect right away.
  if (!user || user.suspended) {
    return NextResponse.json({ user: null });
  }

  return NextResponse.json({
    user: {
      id: payload.userId,
      name: payload.name,
      email: payload.email,
      tier: user.tier,
      role: user.role,
      accessLevel: user.accessLevel,
      permissions: user.permissions,
      aiCredits: user.aiCredits,
    },
  });
}