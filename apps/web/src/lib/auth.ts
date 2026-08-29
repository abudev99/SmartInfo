import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { db, User } from '@smartinfo/db';

export const SESSION_COOKIE = 'si_session';

export type PublicUser = Pick<User, 'id' | 'email' | 'name' | 'organization' | 'role' | 'status'>;

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    organization: user.organization,
    role: user.role,
    status: user.status,
  };
}

/**
 * Resolves the session cookie to a live user record from the store.
 */
export async function getSessionUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE);
  if (!sessionCookie || !sessionCookie.value) return null;

  try {
    const sessionId = sessionCookie.value;
    const session = await db.session.findUnique({
      where: { id: sessionId },
      include: { user: true }
    });

    if (!session || session.expiresAt.getTime() < Date.now()) {
      return null;
    }

    const user = session.user;
    if (!user || user.status === 'BLOKLANGAN') return null;
    return user;
  } catch {
    return null;
  }
}

export function unauthorized(message = 'Tizimga kirilmagan') {
  return NextResponse.json(
    { ok: false, error: { code: 'UNAUTHORIZED', message } },
    { status: 401 }
  );
}

export function forbidden(message = 'Ushbu amal uchun ruxsatingiz yo\'q') {
  return NextResponse.json(
    { ok: false, error: { code: 'FORBIDDEN', message } },
    { status: 403 }
  );
}

/** For API routes: returns the user or an error NextResponse to return immediately. */
export async function requireUser(): Promise<User | NextResponse> {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  return user;
}

/** For API routes: returns the admin user or an error NextResponse to return immediately. */
export async function requireAdmin(): Promise<User | NextResponse> {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  if (user.role !== 'ADMIN') return forbidden();
  return user;
}

export function isNextResponse(value: unknown): value is NextResponse {
  return value instanceof NextResponse;
}

/**
 * Best-effort client IP for rate-limiting keys. `x-forwarded-for` can carry
 * a proxy chain ("client, proxy1, proxy2, ...") — the leftmost entry is the
 * original client. This is only meaningful behind a reverse proxy that sets
 * (and doesn't just forward-as-is) this header; a directly internet-facing
 * Node process would let a caller spoof it outright, same as before.
 */
export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    const first = forwardedFor.split(',')[0]?.trim();
    if (first) return first;
  }
  return request.headers.get('x-real-ip') || '127.0.0.1';
}
