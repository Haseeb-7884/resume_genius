import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Resume from '@/models/Resume';
import UserProfile from '@/models/UserProfile';
import User from '@/models/User';
import { getSessionFromRequest } from '@/lib/auth';
import { getEffectiveAccess } from '@/lib/access';

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  await dbConnect();
  const resumes = await Resume.find({ userId: session.userId }).sort({ updatedAt: -1 });
  return NextResponse.json({ resumes });
}

export async function POST(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  await dbConnect();

  let body: { fromProfile?: boolean; templateId?: string } = {};
  try { body = await req.json(); } catch { /* no body sent — plain blank create */ }

  if (body.fromProfile) {
    // "Build with Profile" is a premium feature. Read fresh from the
    // database rather than trusting the JWT, which can be stale for up
    // to 7 days relative to a tier/access change. Routed through the same
    // getEffectiveAccess() every other gate in the app uses, so this can't
    // drift out of sync with the client-side check or the admin panel.
    const user = await User.findById(session.userId);
    const allowed = user
      ? getEffectiveAccess({ tier: user.tier, accessLevel: user.accessLevel, permissions: user.permissions }).buildWithProfile
      : false;
    if (!allowed) {
      return NextResponse.json({ error: 'Build with Profile is a premium feature.', code: 'PREMIUM_REQUIRED' }, { status: 403 });
    }

    const profile = await UserProfile.findOne({ userId: session.userId });
    const hasRealData = profile && profile.personalInfo?.fullName?.trim();
    if (!hasRealData) {
      return NextResponse.json({ error: 'No profile found — complete your profile first', code: 'NO_PROFILE' }, { status: 400 });
    }
    const resume = await Resume.create({
      userId: session.userId,
      title: `${profile.personalInfo.fullName || session.name}'s Resume`,
      templateId: body.templateId || 'minimal',
      personalInfo: profile.personalInfo,
      experience: profile.experience,
      education: profile.education,
      skills: profile.skills,
    });
    return NextResponse.json({ resume });
  }

  const resume = await Resume.create({
    userId: session.userId,
    title: 'Untitled Resume',
    personalInfo: { fullName: session.name, email: session.email, phone: '', location: '', summary: '' },
  });
  return NextResponse.json({ resume });
}