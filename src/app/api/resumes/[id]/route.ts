import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Resume from '@/models/Resume';
import { getSessionFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const { id } = await params;
  await dbConnect();
  const resume = await Resume.findOne({ _id: id, userId: session.userId });
  if (!resume) return NextResponse.json({ error: 'Resume not found' }, { status: 404 });

  return NextResponse.json({ resume });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const { id } = await params;
  const updates = await req.json();

  await dbConnect();
  const resume = await Resume.findOneAndUpdate(
    { _id: id, userId: session.userId },
    { $set: updates },
    { new: true }
  );
  if (!resume) return NextResponse.json({ error: 'Resume not found' }, { status: 404 });

  return NextResponse.json({ resume });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const { id } = await params;
  await dbConnect();
  const result = await Resume.deleteOne({ _id: id, userId: session.userId });
  if (result.deletedCount === 0) return NextResponse.json({ error: 'Resume not found' }, { status: 404 });

  return NextResponse.json({ success: true });
}