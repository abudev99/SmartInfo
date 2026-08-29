import { NextResponse } from 'next/server';
import { getProjects, getProjectsByUserId, getTemplateBySlug, addProject } from '@smartinfo/db';
import { requireUser, isNextResponse } from '@/lib/auth';

export async function GET() {
  try {
    const user = await requireUser();
    if (isNextResponse(user)) return user;

    let projects = user.role === 'ADMIN' ? await getProjects() : await getProjectsByUserId(user.id);

    // PAYWALL INTEGRITY: Strip content if project is not paid
    projects = projects.map(p => {
      if (p.paidAt) return p;
      const { content, ...rest } = p;
      return rest as any;
    });

    return NextResponse.json({ ok: true, data: projects });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'Loyiha ma\'lumotlarini olishda xatolik' } },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (isNextResponse(user)) return user;

    const body = await request.json();
    const { templateSlug, name, client } = body;

    const template = templateSlug ? await getTemplateBySlug(templateSlug) : undefined;
    const isFree = template?.isFree ?? false;

    // PAYWALL: only free templates are immediately editable. Paid templates
    // are created as pending and become editable once a payment is recorded
    // (see POST /api/payments).
    const newProject = await addProject({
      userId: user.id,
      templateSlug: template?.slug || templateSlug || 'yillik-moliyaviy-hisobot',
      name: name || 'Yangi Hisobot Loyihasi',
      client: client || user.organization || 'Tashkilot',
      status: isFree ? 'Jarayonda' : 'Kutilmoqda',
      amount: template?.price ?? 0,
      paidAt: isFree ? new Date().toISOString() : null,
      editableUntil: isFree ? null : null,
      format: template?.format || 'PDF / Vector SVG',
      content: template?.content ? (template.content as any) : undefined
    });

    return NextResponse.json({ ok: true, data: newProject });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'Yangi loyiha yaratishda xatolik' } },
      { status: 500 }
    );
  }
}
