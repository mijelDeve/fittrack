import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { asUserId, getContainer, type UserId } from '@/composition-root';
import type { AuthSessionDto } from '@/modules/identity';

export const SESSION_COOKIE = 'fittrack_session';
/** La cookie vive el máximo que permiten los navegadores; la caducidad real la decide la base de datos. */
const COOKIE_MAX_AGE = 400 * 24 * 60 * 60;

export interface CurrentUser {
  userId: UserId;
  username: string;
}

/** Usuario de la petición actual (memoizado por petición). */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const user = await getContainer().identity.getSessionUser.execute(token);
  return user ? { userId: asUserId(user.userId), username: user.username } : null;
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  return user;
}

export async function setSessionCookie(session: AuthSessionDto) {
  (await cookies()).set(SESSION_COOKIE, session.token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: getContainer().config.cookieSecure,
    path: '/',
    maxAge: COOKIE_MAX_AGE,
  });
}

export async function clearSessionCookie() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function getSessionToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

/**
 * IP del cliente para el rate limit. Se usa la ÚLTIMA entrada de X-Forwarded-For: la añade el
 * reverse proxy (o Next con la IP del socket si no hay proxy); las anteriores las puede inventar el cliente.
 */
export async function getClientIp(): Promise<string> {
  const h = await headers();
  return h.get('x-forwarded-for')?.split(',').at(-1)?.trim() || h.get('x-real-ip') || 'local';
}
