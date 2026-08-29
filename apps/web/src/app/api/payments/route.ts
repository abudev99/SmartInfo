import { NextResponse } from 'next/server';
import { getPaymentsByUserId, getPayments } from '@smartinfo/db';
import { requireUser, isNextResponse } from '@/lib/auth';

// Payment history only. Actually recording a payment happens exclusively
// through the real Payme/Click provider webhooks (see
// /api/payments/payme and /api/payments/click) — there is deliberately no
// POST handler here. A self-service "mark my own project as paid" route
// would bypass real payment verification entirely and let any signed-in
// user unlock a paid template for free.
export async function GET(request: Request) {
  try {
    const user = await requireUser();
    if (isNextResponse(user)) return user;

    const { searchParams } = new URL(request.url);
    const skip = parseInt(searchParams.get('skip') || '0');
    const take = Math.min(parseInt(searchParams.get('take') || '50'), 100);

    const payments = user.role === 'ADMIN' ? await getPayments(skip, take) : await getPaymentsByUserId(user.id, skip, take);
    return NextResponse.json({ ok: true, data: payments });
  } catch (err) {
    return NextResponse.json({ ok: false, error: { code: 'SERVER_ERROR', message: 'Xatolik' } }, { status: 500 });
  }
}
