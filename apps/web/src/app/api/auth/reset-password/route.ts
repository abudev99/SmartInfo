import { NextResponse } from 'next/server';
import { db, updateUser } from '@smartinfo/db';
import bcrypt from 'bcryptjs';

export async function POST(request: Request) {
  try {
    const { token, password } = await request.json();

    if (!token || !password) {
      return NextResponse.json({ ok: false, error: { code: 'MISSING_FIELDS', message: 'Token va yangi parol kiritilishi shart' } }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ ok: false, error: { code: 'WEAK_PASSWORD', message: 'Parol kamida 6 belgidan iborat bo\'lishi kerak' } }, { status: 400 });
    }

    const resetToken = await db.passwordResetToken.findUnique({
      where: { token },
      include: { user: true }
    });

    if (!resetToken || resetToken.expiresAt.getTime() < Date.now()) {
      return NextResponse.json({ ok: false, error: { code: 'INVALID_TOKEN', message: 'Havola muddati o\'tgan yoki noto\'g\'ri' } }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await updateUser(resetToken.userId, { passwordHash });

    // Invalidate the token
    await db.passwordResetToken.delete({
      where: { id: resetToken.id }
    });

    // Invalidate all existing sessions for security
    await db.session.deleteMany({
      where: { userId: resetToken.userId }
    });

    return NextResponse.json({ ok: true, data: { message: 'Parol muvaffaqiyatli tiklandi. Endi yangi parol bilan tizimga kiring.' } });
  } catch (err) {
    return NextResponse.json({ ok: false, error: { code: 'SERVER_ERROR', message: 'Xatolik yuz berdi' } }, { status: 500 });
  }
}
