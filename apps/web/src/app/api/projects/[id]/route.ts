import { NextResponse } from 'next/server';
import { getProjectById, updateProject } from '@smartinfo/db';
import { requireUser, isNextResponse } from '@/lib/auth';
import { validateAndSanitizeContent } from '@/lib/document-content';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    if (isNextResponse(user)) return user;

    const { id } = await params;
    const project = await getProjectById(id);
    
    if (!project || (project.userId !== user.id && user.role !== 'ADMIN')) {
      return NextResponse.json({ ok: false, error: { code: 'NOT_FOUND', message: 'Loyiha topilmadi' } }, { status: 404 });
    }

    if (!project.paidAt) {
      const { content, ...rest } = project;
      return NextResponse.json({ ok: true, data: rest });
    }

    return NextResponse.json({ ok: true, data: project });
  } catch (err) {
    return NextResponse.json({ ok: false, error: { code: 'SERVER_ERROR', message: 'Xatolik' } }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    if (isNextResponse(user)) return user;

    const { id } = await params;
    const project = await getProjectById(id);
    
    if (!project || (project.userId !== user.id && user.role !== 'ADMIN')) {
      return NextResponse.json({ ok: false, error: { code: 'NOT_FOUND', message: 'Loyiha topilmadi' } }, { status: 404 });
    }

    const body = await request.json();
    const { content } = body;

    // PAYWALL INTEGRITY: an unpaid project (free templates get paidAt set
    // immediately on creation, so this only excludes projects that
    // genuinely haven't been paid for yet) must never accept content
    // writes, and a paid project stops accepting them once its 24-hour
    // edit window has closed.
    if (content) {
      if (!project.paidAt) {
        return NextResponse.json({ ok: false, error: { code: 'PAYMENT_REQUIRED', message: 'Loyiha uchun to\'lov qilinmagan' } }, { status: 403 });
      }
      if (project.editableUntil && new Date(project.editableUntil).getTime() < Date.now()) {
        return NextResponse.json({ ok: false, error: { code: 'EDIT_WINDOW_CLOSED', message: 'Tahrirlash vaqti tugagan (24 soat o\'tgan)' } }, { status: 403 });
      }
    }

    const updates: any = {};
    if (content) {
      const validated = await validateAndSanitizeContent(content);
      if (!validated.ok) {
        return NextResponse.json({ ok: false, error: { code: 'INVALID_CONTENT', message: validated.error } }, { status: 400 });
      }
      updates.content = validated.content;
    }

    const updated = await updateProject(id, updates);
    return NextResponse.json({ ok: true, data: updated });
  } catch (err) {
    return NextResponse.json({ ok: false, error: { code: 'SERVER_ERROR', message: 'Xatolik' } }, { status: 500 });
  }
}
