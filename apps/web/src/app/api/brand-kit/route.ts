import { NextResponse } from 'next/server';
import { db } from '@smartinfo/db';
import { requireUser, isNextResponse } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    if (isNextResponse(user)) return user;

    const brandKit = await db.brandKit.findUnique({
      where: { userId: user.id }
    });

    return NextResponse.json({ ok: true, data: brandKit || {} });
  } catch (err) {
    return NextResponse.json({ ok: false, error: { code: 'SERVER_ERROR', message: 'Xatolik' } }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const user = await requireUser();
    if (isNextResponse(user)) return user;

    const body = await request.json();
    const { logoUrl, primaryColor, secondaryColor, accentColor, textDark, textLight, fontFamily } = body;

    const brandKit = await db.brandKit.upsert({
      where: { userId: user.id },
      update: { logoUrl, primaryColor, secondaryColor, accentColor, textDark, textLight, fontFamily },
      create: { 
        userId: user.id,
        logoUrl, primaryColor, secondaryColor, accentColor, textDark, textLight, fontFamily 
      }
    });

    return NextResponse.json({ ok: true, data: brandKit });
  } catch (err) {
    return NextResponse.json({ ok: false, error: { code: 'SERVER_ERROR', message: 'Xatolik' } }, { status: 500 });
  }
}
