import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';

export async function POST(req: NextRequest) {
  const secret = req.headers.get('x-seed-secret');
  if (!secret || secret !== process.env.ADMIN_SEED_SECRET) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { name, email, password } = await req.json();
  if (!name || !email || !password) {
    return NextResponse.json({ error: 'name, email, and password are required' }, { status: 400 });
  }

  await dbConnect();
  const existing = await User.findOne({ email: email.toLowerCase() });

  if (existing) {
    // accessLevel: 'full' is the real field the rest of the app reads
    // (via getEffectiveAccess) — a stray `hasFullAccess` boolean used to
    // be set here, but that field was never part of the User schema, so
    // Mongoose silently dropped it and this promotion did less than it
    // looked like it did.
    existing.role = 'admin';
    existing.accessLevel = 'full';
    existing.tier = 'premium';
    await existing.save();
    return NextResponse.json({ message: 'Existing user promoted to admin', userId: existing._id });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name, email: email.toLowerCase(), passwordHash, role: 'admin', accessLevel: 'full', tier: 'premium',
  });
  return NextResponse.json({ message: 'Admin created', userId: user._id });
}