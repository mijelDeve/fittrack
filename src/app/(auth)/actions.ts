'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getContainer } from '@/composition-root';
import { failure, invalidInput, type ActionResult } from '../_lib/action-result';
import {
  clearSessionCookie,
  getClientIp,
  getSessionToken,
  setSessionCookie,
} from '../_lib/session';

const credentials = z.object({
  username: z.string().trim().min(1, 'Escribe tu usuario').max(64),
  password: z.string().min(1, 'Escribe tu contraseña').max(256),
});

export async function loginAction(
  _prev: ActionResult | null,
  form: FormData,
): Promise<ActionResult> {
  const parsed = credentials.safeParse(Object.fromEntries(form));
  if (!parsed.success) return invalidInput(parsed.error);
  const result = await getContainer().identity.login.execute({
    ...parsed.data,
    clientKey: await getClientIp(),
  });
  if (!result.ok) return failure(result.error);
  await setSessionCookie(result.value);
  redirect('/');
}

const registration = z
  .object({
    username: z.string().trim().min(1, 'Escribe un usuario').max(64),
    password: z.string().max(256),
    confirm: z.string().max(256),
  })
  .refine((v) => v.password === v.confirm, {
    message: 'Las contraseñas no coinciden',
    path: ['confirm'],
  });

export async function setupAction(
  _prev: ActionResult | null,
  form: FormData,
): Promise<ActionResult> {
  const parsed = registration.safeParse(Object.fromEntries(form));
  if (!parsed.success) return invalidInput(parsed.error);
  const result = await getContainer().identity.registerUser.execute(parsed.data);
  if (!result.ok) return failure(result.error);
  await setSessionCookie(result.value);
  redirect('/');
}

export async function logoutAction(): Promise<void> {
  const token = await getSessionToken();
  if (token) await getContainer().identity.logout.execute(token);
  await clearSessionCookie();
  redirect('/login');
}
