import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import UserProfile from '@/models/UserProfile';
import { getSessionFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  await dbConnect();
  const profile = await UserProfile.findOne({ userId: session.userId });
  return NextResponse.json({ profile: profile || null });
}

export async function PUT(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const updates = await req.json();
  await dbConnect();

  // Upsert — first save creates the profile, later saves update it in place.
  const profile = await UserProfile.findOneAndUpdate(
    { userId: session.userId },
    { $set: { ...updates, userId: session.userId } },
    { new: true, upsert: true }
  );

  return NextResponse.json({ profile });
}