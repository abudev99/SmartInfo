import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { getAdminAuditLogs } from '@smartinfo/db';

export async function GET(req: Request) {
  const user = await requireAdmin();
  if (user instanceof NextResponse) return user;
  
  const { searchParams } = new URL(req.url);
  const skip = parseInt(searchParams.get('skip') || '0');
  const take = parseInt(searchParams.get('take') || '50');
  
  try {
    const logs = await getAdminAuditLogs(skip, take);
    return NextResponse.json({ ok: true, data: logs });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: { code: 'DB_ERROR', message: err.message } }, { status: 500 });
  }
}
