import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import SparkLog, { SparkField } from '@/models/SparkLog';
import { getSessionFromRequest } from '@/lib/auth';

const VALID_FIELDS: SparkField[] = ['profile_summary', 'profile_experience_bullets', 'resume_summary', 'resume_experience_bullets'];

// Records whether a Spark suggestion was accepted or rejected. Pure
// logging — doesn't touch credits or gate anything, just builds up the
// accept/reject history the project notes call for.
export async function POST(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const { field, originalText, suggestedText, accepted } = body as {
    field?: string;
    originalText?: string;
    suggestedText?: string;
    accepted?: boolean;
  };

  if (!field || !VALID_FIELDS.includes(field as SparkField)) {
    return NextResponse.json({ error: 'Invalid or missing "field"' }, { status: 400 });
  }
  if (typeof originalText !== 'string' || typeof suggestedText !== 'string' || typeof accepted !== 'boolean') {
    return NextResponse.json({ error: 'originalText, suggestedText, and accepted are all required' }, { status: 400 });
  }

  await dbConnect();
  await SparkLog.create({
    userId: session.userId,
    field: field as SparkField,
    originalText,
    suggestedText,
    accepted,
  });

  return NextResponse.json({ success: true });
}
