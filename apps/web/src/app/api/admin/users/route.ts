import { NextResponse } from 'next/server';
import { db, getUsers, getUserById, getUserByEmail, updateUser, addUser, deleteUser, addAdminAuditLog, User } from '@smartinfo/db';
import { requireAdmin, isNextResponse } from '@/lib/auth';
import bcrypt from 'bcryptjs';

function toSafeUser(user: User) {
  const { passwordHash, ...safe } = user;
  return safe;
}

export async function GET(request: Request) {
  try {
    const admin = await requireAdmin();
    if (isNextResponse(admin)) return admin;

    const { searchParams } = new URL(request.url);
    const skip = parseInt(searchParams.get('skip') || '0');
    const take = Math.min(parseInt(searchParams.get('take') || '50'), 100);

    const [users, total] = await Promise.all([
      getUsers(skip, take),
      db.user.count()
    ]);

    return NextResponse.json({ ok: true, data: users.map(toSafeUser), total });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'Foydalanuvchilarni yuklashda xatolik' } },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await requireAdmin();
    if (isNextResponse(admin)) return admin;

    const body = await request.json();
    const { userId, status, role, name, organization } = body;

    if (status && !['FAOL', 'BLOKLANGAN'].includes(status)) {
      return NextResponse.json({ ok: false, error: { code: 'INVALID_STATUS', message: 'Holat qiymati noto\'g\'ri' } }, { status: 400 });
    }
    if (role && !['ADMIN', 'USER'].includes(role)) {
      return NextResponse.json({ ok: false, error: { code: 'INVALID_ROLE', message: 'Rol qiymati noto\'g\'ri' } }, { status: 400 });
    }

    let user = await getUserById(userId);
    if (!user) return NextResponse.json({ ok: false, error: { code: 'NOT_FOUND', message: 'Topilmadi' } }, { status: 404 });
    const old = { status: user.status, role: user.role, name: user.name, organization: user.organization };
    const updates: any = {};
    if (status) updates.status = status;
    if (role) updates.role = role;
    if (name) updates.name = name;
    if (organization) updates.organization = organization;

    if (Object.keys(updates).length > 0) {
      user = await updateUser(userId, updates);
      await addAdminAuditLog({
        adminId: admin.id,
        action: 'USER_UPDATED',
        targetType: 'User',
        targetId: userId,
        detail: { old, new: updates }
      });
    }

    

    return NextResponse.json({ ok: true, data: user ? toSafeUser(user) : user });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'Foydalanuvchi ma\'lumotlarini yangilashda xatolik' } },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    if (isNextResponse(admin)) return admin;

    const body = await request.json();
    const { email, password, name, organization, role } = body;

    if (!email || await getUserByEmail(email)) {
      return NextResponse.json(
        { ok: false, error: { code: 'EMAIL_TAKEN', message: 'Ushbu elektron pochta allaqachon mavjud yoki kiritilmagan' } },
        { status: 409 }
      );
    }

    const rawPassword = password || 'user123';
    const passwordHash = await bcrypt.hash(rawPassword, 10);

    const newUser = await addUser({
      email,
      passwordHash,
      name: name || 'Yangi Foydalanuvchi',
      organization: organization || 'Tashkilot',
      role: role || 'USER',
      status: 'FAOL'
    });
    await addAdminAuditLog({
      adminId: admin.id,
      action: 'USER_CREATED',
      targetType: 'User',
      targetId: newUser.id,
      detail: { email: newUser.email }
    });


    return NextResponse.json({ ok: true, data: toSafeUser(newUser) });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'Foydalanuvchi qo\'shishda xatolik' } },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const admin = await requireAdmin();
    if (isNextResponse(admin)) return admin;

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { ok: false, error: { code: 'MISSING_USER_ID', message: 'User ID kiritilmadi' } },
        { status: 400 }
      );
    }

    if (userId === admin.id) {
      return NextResponse.json(
        { ok: false, error: { code: 'CANNOT_DELETE_SELF', message: 'O\'zingizni o\'chira olmaysiz' } },
        { status: 400 }
      );
    }

    
    try {
      await deleteUser(userId);
      await addAdminAuditLog({
        adminId: admin.id,
        action: 'USER_DELETED',
        targetType: 'User',
        targetId: userId,
        detail: {}
      });
    } catch (e: any) {
      if (e.code === 'P2003') {
        return NextResponse.json({ ok: false, error: { code: 'HAS_DEPENDENTS', message: 'Foydalanuvchiga tegishli loyihalar mavjudligi sababli o\'chirib bo\'lmaydi.' } }, { status: 409 });
      }
      throw e;
    }

    return NextResponse.json({ ok: true, data: { deleted: true } });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'Foydalanuvchini o\'chirishda xatolik' } },
      { status: 500 }
    );
  }
}
