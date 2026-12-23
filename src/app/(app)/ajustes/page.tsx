import type { Metadata } from 'next';
import { getContainer } from '@/composition-root';
import { Button } from '@/ui/Button';
import { Card, CardTitle } from '@/ui/Card';
import { PageHeader } from '@/ui/PageHeader';
import { logoutAction } from '../../(auth)/actions';
import { requireUser } from '../../_lib/session';
import { BackupCard } from './_components/BackupCard';
import { EnergyCard } from './_components/EnergyCard';
import { ExerciseManager } from './_components/ExerciseManager';
import { FoodManager } from './_components/FoodManager';
import { GoalsForm } from './_components/GoalsForm';
import { PasswordForm } from './_components/PasswordForm';

export const metadata: Metadata = { title: 'Ajustes' };

export default async function SettingsPage() {
  const user = await requireUser();
  const { nutrition, training, bodyMetrics } = getContainer();
  const goals = await nutrition.getGoals.execute(user.userId);
  const [exercises, foods, energy] = await Promise.all([
    training.listExercises.execute(user.userId),
    nutrition.listFoods.execute(user.userId),
    bodyMetrics.getEnergyOverview.execute(user.userId, { weightUnit: goals.weightUnit }),
  ]);
  return (
    <>
      <PageHeader title="Ajustes" subtitle={`Sesión iniciada como ${user.username}`} />
      <div className="desk:grid-cols-2 desk:items-start grid gap-4">
        <div className="flex flex-col gap-4">
          <Card role="region" aria-label="Gasto calórico">
            <CardTitle>Gasto calórico</CardTitle>
            <EnergyCard overview={energy} goals={goals} />
          </Card>
          <Card role="region" aria-label="Objetivos diarios">
            <CardTitle>Objetivos diarios</CardTitle>
            {/* Se vuelve a montar si los objetivos cambian desde «Gasto calórico» */}
            <GoalsForm key={JSON.stringify(goals)} goals={goals} />
          </Card>
        </div>
        <div className="flex flex-col gap-4">
          <Card role="region" aria-label="Copia de seguridad">
            <CardTitle>Copia de seguridad</CardTitle>
            <BackupCard />
          </Card>
          <Card role="region" aria-label="Cambiar contraseña">
            <CardTitle>Cambiar contraseña</CardTitle>
            <PasswordForm />
          </Card>
        </div>
        <Card role="region" aria-label="Ejercicios">
          <CardTitle>Ejercicios</CardTitle>
          <ExerciseManager exercises={exercises} />
        </Card>
        <Card className="flex flex-col" role="region" aria-label="Alimentos">
          <CardTitle>Alimentos</CardTitle>
          <FoodManager foods={foods} />
        </Card>
        <Card role="region" aria-label="Sesión">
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
