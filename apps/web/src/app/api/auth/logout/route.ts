import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { SESSION_COOKIE } from '@/lib/auth';
import { db } from '@smartinfo/db';

export async function POST() {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE);
  
  if (sessionCookie?.value) {
    try {
      await db.session.delete({ where: { id: sessionCookie.value } });
    } catch (err) {
      // ignore if not found
    }
  }

  const response = NextResponse.json({ ok: true, data: { loggedOut: true } });
  response.cookies.set({
    name: SESSION_COOKIE,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0
  });
  return response;
}
