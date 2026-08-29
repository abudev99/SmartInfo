import { NextResponse } from 'next/server';
import { db, getUserByEmail } from '@smartinfo/db';
import { getClientIp } from '@/lib/auth';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { checkRateLimit } from '@/lib/rate-limit';
import { z } from 'zod';

const forgotSchema = z.object({
  email: z.string().email('Email formati noto\'g\'ri'),
});

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    if (!checkRateLimit(`forgot-password:${ip}`, 3)) {
      return NextResponse.json({ ok: false, error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Juda ko\'p urinishlar' } }, { status: 429 });
    }

    const raw = await request.json();
    const parsed = forgotSchema.safeParse(raw);
    if (!parsed.success) {
      // Still return success-looking response to prevent email enumeration,
      // but do it early before hitting the DB.
      return NextResponse.json({ ok: true, data: { message: 'Agar pochtangiz bazada bo\'lsa, unga xat yuborildi' } });
    }
    const { email } = parsed.data;

    const user = await getUserByEmail(email);
    if (!user) {
      // Return success anyway to prevent email enumeration
      return NextResponse.json({ ok: true, data: { message: 'Agar pochtangiz bazada bo\'lsa, unga xat yuborildi' } });
    }

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60); // 1 hour

    await db.passwordResetToken.create({
      data: {
        userId: user.id,
        token,
        expiresAt
      }
    });

    const resetLink = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/auth/yangi-parol?token=${token}`;

    const smtpHost = process.env.SMTP_HOST;
    if (!smtpHost) {
      // Dev mode: just log to console, no real email sending
      console.log('[DEV] Password reset link:', resetLink);
    } else {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587'),
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });

      try {
        await transporter.sendMail({
          from: '"SmartInfo" <noreply@smartinfo.uz>',
          to: email,
          subject: 'SmartInfo - Parolni tiklash',
          text: `Parolingizni tiklash uchun quyidagi havolaga kiring: ${resetLink}\n\nBu havola 1 soatdan so'ng o'z kuchini yo'qotadi.`,
        });
      } catch (e) {
        console.warn('Failed to send password reset email. Link is:', resetLink);
      }
    }

    return NextResponse.json({ ok: true, data: { message: 'Agar pochtangiz bazada bo\'lsa, unga xat yuborildi' } });
  } catch (err) {
    return NextResponse.json({ ok: false, error: { code: 'SERVER_ERROR', message: 'Xatolik yuz berdi' } }, { status: 500 });
  }
}
