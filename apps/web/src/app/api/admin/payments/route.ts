import { NextResponse } from 'next/server';
import { db, getPayments, addPayment, updatePaymentStatus, updateProject, addAdminAuditLog } from '@smartinfo/db';
import { requireAdmin, isNextResponse } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    const admin = await requireAdmin();
    if (isNextResponse(admin)) return admin;

    const { searchParams } = new URL(request.url);
    const skip = parseInt(searchParams.get('skip') || '0');
    const take = Math.min(parseInt(searchParams.get('take') || '50'), 100);

    const [payments, total] = await Promise.all([
      getPayments(skip, take),
      db.payment.count()
    ]);

    return NextResponse.json({ ok: true, data: payments, total });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'To\'lovlar jurnalini olishda xatolik' } },
      { status: 500 }
    );
  }
}

// Records an offline/contract (BANK) payment for a specific pending project
// and unlocks it exactly like a real Payme/Click completion would — a
// payment row with no matching project update would just be bookkeeping
// with no actual effect on the paywall.
export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    if (isNextResponse(admin)) return admin;

    const body = await request.json();
    const { projectId, provider, description } = body;

    if (!projectId || typeof projectId !== 'string') {
      return NextResponse.json(
        { ok: false, error: { code: 'MISSING_PROJECT_ID', message: 'Loyiha tanlanmagan' } },
        { status: 400 }
      );
    }

    const project = await db.project.findUnique({ where: { id: projectId } });
    if (!project) {
      return NextResponse.json(
        { ok: false, error: { code: 'NOT_FOUND', message: 'Loyiha topilmadi' } },
        { status: 404 }
      );
    }

    if (project.paidAt) {
      return NextResponse.json(
        { ok: false, error: { code: 'ALREADY_PAID', message: 'Ushbu loyiha uchun to\'lov allaqachon amalga oshirilgan' } },
        { status: 409 }
      );
    }

    const newPayment = await addPayment({
      userId: project.userId,
      projectId: project.id,
      provider: provider === 'PAYME' || provider === 'CLICK' ? provider : 'BANK',
      amount: project.amount,
      description: description || 'Shartnoma asosidagi to\'lov',
      status: 'Tugallangan'
    });

    const paidAt = new Date();
    const editableUntil = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const updatedProject = await updateProject(project.id, {
      paidAt,
      editableUntil,
      status: 'Jarayonda'
    });

    await addAdminAuditLog({
      adminId: admin.id,
      action: 'PAYMENT_CREATED',
      targetType: 'Payment',
      targetId: newPayment.id,
      detail: { projectId: project.id, amount: newPayment.amount, provider: newPayment.provider }
    });

    return NextResponse.json({ ok: true, data: { payment: newPayment, project: updatedProject } });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'To\'lov qo\'shishda xatolik' } },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await requireAdmin();
    if (isNextResponse(admin)) return admin;

    const body = await request.json();
    const { paymentId, status } = body;

    const VALID_STATUSES = ['Tugallangan', 'Kutilmoqda', 'Qaytarilgan'];
    if (!VALID_STATUSES.includes(status)) {
      return NextResponse.json(
        { ok: false, error: { code: 'INVALID_STATUS', message: 'Holat qiymati noto\'g\'ri' } },
        { status: 400 }
      );
    }

    const oldP = await db.payment.findUnique({ where: { id: paymentId } });
    if (!oldP) {
      return NextResponse.json(
        { ok: false, error: { code: 'NOT_FOUND', message: 'To\'lov topilmadi' } },
        { status: 404 }
      );
    }

    const updated = await updatePaymentStatus(paymentId, status);
    await addAdminAuditLog({
      adminId: admin.id,
      action: 'PAYMENT_STATUS_UPDATED',
      targetType: 'Payment',
      targetId: paymentId,
      detail: { old: oldP?.status, new: status }
    });

    return NextResponse.json({ ok: true, data: updated });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'To\'lov holatini yangilashda xatolik' } },
      { status: 500 }
    );
  }
}
