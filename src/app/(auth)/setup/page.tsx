import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getContainer } from '@/composition-root';
import { PASSWORD_MIN_LENGTH } from '@/modules/identity';
import { setupAction } from '../actions';
import { AuthForm } from '../AuthForm';

export const metadata: Metadata = { title: 'Crear cuenta' };
export const dynamic = 'force-dynamic';

export default async function SetupPage() {
  const status = await getContainer().identity.getSetupStatus.execute();
  if (!status.registrationOpen) redirect('/login');
  return (
    <>
      {status.needsSetup ? (
        <p className="bg-accent-soft mb-6 rounded-xl px-4 py-3 text-sm">
          Bienvenido. Crea la primera cuenta; después el registro quedará cerrado.
        </p>
      ) : null}
      <AuthForm
        mode="setup"
        action={setupAction}
        minPasswordLength={PASSWORD_MIN_LENGTH}
        alternate={status.needsSetup ? undefined : { href: '/login', label: 'Ya tengo cuenta' }}
      />
    </>
  );
}
