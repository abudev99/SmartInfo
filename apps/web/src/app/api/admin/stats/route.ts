import { NextResponse } from 'next/server';
import { getAdminStats } from '@smartinfo/db';
import { requireAdmin, isNextResponse } from '@/lib/auth';

export async function GET() {
  try {
    const admin = await requireAdmin();
    if (isNextResponse(admin)) return admin;

    const stats = await getAdminStats();
    return NextResponse.json({ ok: true, data: stats });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'Admin statistikasini olishda xatolik' } },
      { status: 500 }
    );
  }
}
