import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getContainer } from '@/composition-root';
import { PASSWORD_MIN_LENGTH } from '@/modules/identity';
import { getCurrentUser } from '../../_lib/session';
import { loginAction } from '../actions';
import { AuthForm } from '../AuthForm';

export const metadata: Metadata = { title: 'Entrar' };
export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  const status = await getContainer().identity.getSetupStatus.execute();
  if (status.needsSetup) redirect('/setup');
  if (await getCurrentUser()) redirect('/');
  return (
    <AuthForm
      mode="login"
      action={loginAction}
      minPasswordLength={PASSWORD_MIN_LENGTH}
      alternate={
        status.registrationOpen ? { href: '/setup', label: 'Crear una cuenta nueva' } : undefined
      }
    />
  );
}
