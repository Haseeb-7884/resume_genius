import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, SESSION_COOKIE } from '@/lib/auth';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';

// Shared check for every admin-only API route. Reads role fresh from the
// database, same reasoning as /api/auth/me reading tier fresh — a JWT can
// be up to 7 days stale relative to a manual role change.
export async function requireAdmin(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) {
    return { error: NextResponse.json({ error: 'Not authenticated' }, { status: 401 }) } as const;
  }
  const payload = verifyToken(token);
  if (!payload) {
    return { error: NextResponse.json({ error: 'Not authenticated' }, { status: 401 }) } as const;
  }

  await dbConnect();
  const adminUser = await User.findById(payload.userId);
  if (!adminUser || adminUser.role !== 'admin') {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) } as const;
  }

  return { adminUser } as const;
}