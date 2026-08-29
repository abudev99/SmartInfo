import { NextResponse } from 'next/server';
import { getUserByEmail, addUser, db } from '@smartinfo/db';
import { SESSION_COOKIE, toPublicUser, getClientIp } from '@/lib/auth';
import bcrypt from 'bcryptjs';
import { checkRateLimit } from '@/lib/rate-limit';
import { z } from 'zod';

const registerSchema = z.object({
  firstName: z.string().min(1, 'Ism kiritilishi shart'),
  lastName: z.string().min(1, 'Familiya kiritilishi shart'),
  company: z.string().optional(),
  email: z.string().email('Email formati noto\'g\'ri'),
  password: z.string().min(6, 'Parol kamida 6 belgidan iborat bo\'lishi kerak'),
});

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    if (!checkRateLimit(`register:${ip}`, 5)) {
      return NextResponse.json({ ok: false, error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Juda ko\'p urinishlar, iltimos kuting' } }, { status: 429 });
    }

    const raw = await request.json();
    const parsed = registerSchema.safeParse(raw);
    if (!parsed.success) {
      const message = parsed.error.errors[0]?.message || 'Kiritilgan ma\'lumotlar noto\'g\'ri';
      return NextResponse.json(
        { ok: false, error: { code: 'VALIDATION_ERROR', message } },
        { status: 400 },
      );
    }

    const { firstName, lastName, company, email, password } = parsed.data;

    if (await getUserByEmail(email)) {
      return NextResponse.json(
        { ok: false, error: { code: 'EMAIL_TAKEN', message: 'Ushbu elektron pochta allaqachon ro\'yxatdan o\'tgan' } },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const newUser = await addUser({
      email,
      passwordHash,
      name: `${firstName} ${lastName}`.trim(),
      organization: company || 'Belgilanmagan',
      role: 'USER',
      status: 'FAOL'
    });

    const responseData = {
      user: toPublicUser(newUser),
      redirectUrl: '/cabinet'
    };

    const response = NextResponse.json({ ok: true, data: responseData });

    // Create Real Session
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const session = await db.session.create({
      data: {
        userId: newUser.id,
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
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'Ro\'yxatdan o\'tishda xatolik yuz berdi' } },
      { status: 500 }
    );
  }
}
