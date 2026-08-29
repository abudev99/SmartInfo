import { NextResponse } from 'next/server';
import { getSessionUser, toPublicUser, unauthorized, requireUser, isNextResponse } from '@/lib/auth';
import { updateUser } from '@smartinfo/db';
import { z } from 'zod';

const meUpdateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  organization: z.string().max(200).optional(),
});

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();

    return NextResponse.json({ ok: true, data: toPublicUser(user) });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'Server xatoligi' } },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser();
    if (isNextResponse(user)) return user;

    const raw = await request.json();
    const parsed = meUpdateSchema.safeParse(raw);
    if (!parsed.success) {
      const message = parsed.error.errors[0]?.message || 'Kiritilgan ma\'lumotlar noto\'g\'ri';
      return NextResponse.json(
        { ok: false, error: { code: 'VALIDATION_ERROR', message } },
        { status: 400 },
      );
    }

    const updates: { name?: string; organization?: string } = {};
    if (parsed.data.name !== undefined) updates.name = parsed.data.name;
    if (parsed.data.organization !== undefined) updates.organization = parsed.data.organization;

    if (Object.keys(updates).length > 0) {
      const updated = await updateUser(user.id, updates);
      return NextResponse.json({ ok: true, data: toPublicUser(updated) });
    }
    return NextResponse.json({ ok: true, data: toPublicUser(user) });
  } catch (err) {
    return NextResponse.json({ ok: false, error: { code: 'SERVER_ERROR', message: 'Server xatoligi' } }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await requireUser();
    if (isNextResponse(user)) return user;

    // Delete session cookie
    const { cookies } = await import('next/headers');
    const { SESSION_COOKIE } = await import('@/lib/auth');
    (await cookies()).delete(SESSION_COOKIE);

    try {
      const { deleteUser } = await import('@smartinfo/db');
      await deleteUser(user.id);
    } catch (e: any) {
      if (e.code === 'P2003') {
        // Has dependents (projects, etc), soft-delete / anonymize instead of hard-delete
        await updateUser(user.id, {
          name: 'Deleted User',
          email: `deleted_${user.id}@smartinfo.uz`,
          organization: 'Deleted',
          passwordHash: 'deleted',
          status: 'BLOKLANGAN'
        });
      } else {
        throw e;
      }
    }
    
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ ok: false, error: { code: 'SERVER_ERROR', message: 'Xatolik' } }, { status: 500 });
  }
}
