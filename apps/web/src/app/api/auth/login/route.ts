import { NextResponse } from 'next/server';
import { getUserByEmail, db } from '@smartinfo/db';
import { SESSION_COOKIE, toPublicUser, getClientIp } from '@/lib/auth';
import bcrypt from 'bcryptjs';
import { checkRateLimit } from '@/lib/rate-limit';
import { z } from 'zod';

const loginSchema = z.object({
  email: z.string().email('Email formati noto\'g\'ri'),
  password: z.string().min(1, 'Parol kiritilishi shart'),
});

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    if (!checkRateLimit(`login:${ip}`, 10)) {
      return NextResponse.json({ ok: false, error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Juda ko\'p urinishlar, iltimos kuting' } }, { status: 429 });
    }

    const raw = await request.json();
    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) {
      const message = parsed.error.errors[0]?.message || 'Kiritilgan ma\'lumotlar noto\'g\'ri';
      return NextResponse.json(
        { ok: false, error: { code: 'VALIDATION_ERROR', message } },
        { status: 400 },
      );
    }
    const { email, password } = parsed.data;

    const user = await getUserByEmail(email);

    if (!user) {
      return NextResponse.json(
        { ok: false, error: { code: 'INVALID_CREDENTIALS', message: 'Elektron pochta yoki parol noto\'g\'ri' } },
        { status: 401 }
      );
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      return NextResponse.json(
        { ok: false, error: { code: 'INVALID_CREDENTIALS', message: 'Elektron pochta yoki parol noto\'g\'ri' } },
        { status: 401 }
      );
    }

    if (user.status === 'BLOKLANGAN') {
      return NextResponse.json(
        { ok: false, error: { code: 'USER_BLOCKED', message: 'Hisobingiz ma\'muriyat tomonidan vaqtincha muzlatilgan' } },
        { status: 403 }
      );
    }

    // Prepare response data
    const responseData = {
      user: toPublicUser(user),
      redirectUrl: user.role === 'ADMIN' ? '/admin' : '/cabinet'
    };

    const response = NextResponse.json({ ok: true, data: responseData });

    // Create Real Session
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const session = await db.session.create({
      data: {
        userId: user.id,
        expiresAt
      }
    });

    response.cookies.set({
      name: SESSION_COOKIE,
      value: session.id,
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      expires: expiresAt
    });

    return response;

  } catch (err) {
    console.error('Login Error:', err);
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'Tizim xatoligi yuz berdi' } },
      { status: 500 }
    );
  }
}
