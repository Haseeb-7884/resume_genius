import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import { requireAdmin } from '@/lib/adminGuard';

export async function GET(req: NextRequest) {
  const check = await requireAdmin(req);
  if (check.error) return check.error;

  await dbConnect();
  const users = await User.find({}, 'name email tier role accessLevel permissions suspended createdAt').sort({ createdAt: -1 });
  return NextResponse.json({ users });
}