import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';

// Visit /api/health after setting up your MongoDB URI to confirm the
// connection actually works before building real features on top of it.
export async function GET() {
  try {
    const mongoose = await dbConnect();
    return NextResponse.json({
      status: 'ok',
      database: mongoose.connection.name,
      readyState: mongoose.connection.readyState, // 1 = connected
    });
  } catch (error) {
    console.error('Database connection failed:', error);
    return NextResponse.json({ status: 'error', message: 'Database connection failed' }, { status: 500 });
  }
}
