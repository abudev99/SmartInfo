import { NextResponse } from 'next/server';
import { db, getAiLogs } from '@smartinfo/db';
import { requireAdmin, isNextResponse } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    const admin = await requireAdmin();
    if (isNextResponse(admin)) return admin;

    const { searchParams } = new URL(request.url);
    const skip = parseInt(searchParams.get('skip') || '0');
    const take = Math.min(parseInt(searchParams.get('take') || '50'), 100);

    const [aiLogs, total] = await Promise.all([
      getAiLogs(skip, take),
      db.aiLog.count()
    ]);

    return NextResponse.json({ ok: true, data: aiLogs, total });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'AI audit loglarini olishda xatolik' } },
      { status: 500 }
    );
  }
}
