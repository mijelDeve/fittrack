import type { Metadata } from 'next';
import { getContainer } from '@/composition-root';
import { Button } from '@/ui/Button';
import { Card, CardTitle } from '@/ui/Card';
import { PageHeader } from '@/ui/PageHeader';
import { logoutAction } from '../../(auth)/actions';
import { requireUser } from '../../_lib/session';
import { GoalsForm } from './_components/GoalsForm';

export const metadata: Metadata = { title: 'Ajustes' };

export default async function SettingsPage() {
  const user = await requireUser();
  const goals = await getContainer().nutrition.getGoals.execute(user.userId);
  return (
    <>
      <PageHeader title="Ajustes" />
      <div className="flex flex-col gap-4">
        <Card>
          <CardTitle>Objetivos diarios</CardTitle>
          <GoalsForm goals={goals} />
        </Card>
        <Card>
          <CardTitle>Sesión</CardTitle>
          <form action={logoutAction}>
            <Button type="submit" variant="secondary">
              Cerrar sesión
            </Button>
          </form>
        </Card>
      </div>
    </>
  );
}
