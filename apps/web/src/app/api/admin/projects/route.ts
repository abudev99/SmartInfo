import { NextResponse } from 'next/server';
import { db, getProjects, getProjectById, updateProject, deleteProject, addAdminAuditLog, Prisma } from '@smartinfo/db';
import { requireAdmin, isNextResponse } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    const admin = await requireAdmin();
    if (isNextResponse(admin)) return admin;

    const { searchParams } = new URL(request.url);
    const skip = parseInt(searchParams.get('skip') || '0');
    const take = Math.min(parseInt(searchParams.get('take') || '50'), 100);

    const [projects, total] = await Promise.all([
      getProjects(skip, take),
      db.project.count()
    ]);

    return NextResponse.json({ ok: true, data: projects, total });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'Loyihalarni yuklashda xatolik' } },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await requireAdmin();
    if (isNextResponse(admin)) return admin;

    const body = await request.json();
    const { id, status, extendHours } = body;

    if (status && !['Tugallangan', 'Jarayonda', 'Kutilmoqda'].includes(status)) {
      return NextResponse.json(
        { ok: false, error: { code: 'INVALID_STATUS', message: 'Holat qiymati noto\'g\'ri' } },
        { status: 400 }
      );
    }

    const project = await getProjectById(id);
    if (!project) {
      return NextResponse.json(
        { ok: false, error: { code: 'NOT_FOUND', message: 'Loyiha topilmadi' } },
        { status: 404 }
      );
    }

    const updates: Prisma.ProjectUpdateInput = {};
    if (status && status !== project.status) {
      if (project.status === 'Tugallangan') {
        return NextResponse.json({ ok: false, error: { code: 'INVALID_TRANSITION', message: "Tugallangan loyihani orqaga qaytarib bo'lmaydi" } }, { status: 400 });
      }
      if (status === 'Jarayonda' && !project.paidAt) {
        return NextResponse.json({ ok: false, error: { code: 'INVALID_TRANSITION', message: "To'lov qilinmagan loyihani 'Jarayonda' holatiga o'tkazib bo'lmaydi" } }, { status: 400 });
      }
      updates.status = status;
    }
    
    if (extendHours) {
      const currentExpiry = project.editableUntil ? new Date(project.editableUntil).getTime() : Date.now();
      updates.editableUntil = new Date(currentExpiry + extendHours * 60 * 60 * 1000);
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ ok: true, data: project });
    }

    const updated = await updateProject(id, updates);
    
    await addAdminAuditLog({
      adminId: admin.id,
      action: 'PROJECT_UPDATED',
      targetType: 'Project',
      targetId: id,
      detail: { old: { status: project.status, editableUntil: project.editableUntil?.toISOString() ?? null }, new: JSON.parse(JSON.stringify(updates)) }
    });
    
    return NextResponse.json({ ok: true, data: updated });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'Loyihani yangilashda xatolik' } },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const admin = await requireAdmin();
    if (isNextResponse(admin)) return admin;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { ok: false, error: { code: 'MISSING_ID', message: 'Loyiha ID si ko\'rsatilmadi' } },
        { status: 400 }
      );
    }

    await deleteProject(id);
    
    await addAdminAuditLog({
      adminId: admin.id,
      action: 'PROJECT_DELETED',
      targetType: 'Project',
      targetId: id,
      detail: {}
    });

    return NextResponse.json({ ok: true, data: { deleted: true } });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'Loyihani o\'chirishda xatolik' } },
      { status: 500 }
    );
  }
}
