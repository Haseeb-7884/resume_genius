import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import Resume from '@/models/Resume';
import UserProfile from '@/models/UserProfile';
import { requireAdmin } from '@/lib/adminGuard';
import { FULL_ACCESS_CREDIT_GRANT } from '@/lib/ai/credits';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const check = await requireAdmin(req);
  if (check.error) return check.error;

  const { id } = await params;
  const body = await req.json();

  await dbConnect();
  const target = await User.findById(id);
  if (!target) return NextResponse.json({ error: 'User not found' }, { status: 404 });
  if (target.role === 'admin') {
    return NextResponse.json({ error: 'Admin accounts cannot be modified from this panel' }, { status: 403 });
  }

  const updates: Record<string, unknown> = {};

  if (body.accessLevel !== undefined) {
    if (!['full', 'medium', 'limited'].includes(body.accessLevel)) {
      return NextResponse.json({ error: 'Invalid accessLevel' }, { status: 400 });
    }

    // Full access is a one-way door — once granted, it cannot be walked
    // back to medium/limited from this panel. Enforced here, server-side,
    // not just hidden in the UI, so it can't be bypassed by calling the
    // API directly.
    if (target.accessLevel === 'full' && body.accessLevel !== 'full') {
      return NextResponse.json(
        { error: 'Full access cannot be revoked once granted.' },
        { status: 403 }
      );
    }

    updates.accessLevel = body.accessLevel;

    // Granting full access also upgrades the underlying tier to premium,
    // so the account reflects premium everywhere (not just bypassing
    // gates) — the plan itself changes, not just what's unlocked. Same
    // reasoning extends to AI credits: full access means "everything
    // unlocked," so it gets topped up too, even though it isn't literally
    // unlimited (see src/lib/ai/credits.ts).
    if (body.accessLevel === 'full') {
      updates.tier = 'premium';
      updates['aiCredits.remaining'] = FULL_ACCESS_CREDIT_GRANT;
    }
  }

  if (body.permissions !== undefined) {
    updates.permissions = {
      templateExecutive: !!body.permissions.templateExecutive,
      templateModern: !!body.permissions.templateModern,
      buildWithProfile: !!body.permissions.buildWithProfile,
      pdfExport: !!body.permissions.pdfExport,
      aiAccess: !!body.permissions.aiAccess,
    };
  }

  if (body.suspended !== undefined) {
    updates.suspended = !!body.suspended;
  }

  const user = await User.findByIdAndUpdate(id, updates, { new: true }).select(
    'name email tier role accessLevel permissions suspended createdAt'
  );

  return NextResponse.json({ user });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const check = await requireAdmin(req);
  if (check.error) return check.error;

  const { id } = await params;
  await dbConnect();

  const target = await User.findById(id);
  if (!target) return NextResponse.json({ error: 'User not found' }, { status: 404 });
  if (target.role === 'admin') {
    return NextResponse.json({ error: 'Admin accounts cannot be deleted from this panel' }, { status: 403 });
  }

  await Resume.deleteMany({ userId: id });
  await UserProfile.deleteOne({ userId: id });
  await User.findByIdAndDelete(id);

  return NextResponse.json({ success: true });
}