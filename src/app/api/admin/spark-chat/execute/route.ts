import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/adminGuard';
import { WRITE_TOOL_NAMES, applyWriteTool } from '@/lib/ai/adminTools';
import { AdminActionError } from '@/lib/adminActions';

// The only route in this feature that actually changes data — called
// exclusively after the admin clicks "Confirm" on a pending action card.
// Re-validates the tool name against the same write allow-list and
// re-runs the same checks (admin immunity, one-way full-access door) as
// the preview step, rather than trusting anything the client sent as-is.
export async function POST(req: NextRequest) {
  const check = await requireAdmin(req);
  if (check.error) return check.error;

  const body = await req.json().catch(() => ({}));
  const { tool, args } = body as { tool?: string; args?: Record<string, unknown> };

  if (!tool || !(WRITE_TOOL_NAMES as readonly string[]).includes(tool)) {
    return NextResponse.json({ error: 'Unknown or disallowed action' }, { status: 400 });
  }

  try {
    const message = await applyWriteTool(tool, args || {});
    return NextResponse.json({ success: true, message });
  } catch (err) {
    if (err instanceof AdminActionError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error('Admin action execution error:', err);
    return NextResponse.json({ error: 'Something went wrong performing that action.' }, { status: 500 });
  }
}
