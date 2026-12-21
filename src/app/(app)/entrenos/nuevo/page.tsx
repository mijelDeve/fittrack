import type { Metadata } from 'next';
import { getContainer, todayIso } from '@/composition-root';
import { PageHeader } from '@/ui/PageHeader';
import { requireUser } from '../../../_lib/session';
import { getWeightUnit } from '../../_lib/preferences';
import { WorkoutEditor } from '../_components/WorkoutEditor';

export const metadata: Metadata = { title: 'Nuevo entreno' };

export default async function NewWorkoutPage() {
  const user = await requireUser();
  const [exercises, unit] = await Promise.all([
    getContainer().training.listExercises.execute(user.userId),
    getWeightUnit(user.userId),
  ]);
  return (
    <>
      <PageHeader title="Nuevo entreno" />
      <WorkoutEditor exercises={exercises} initialHistory={{}} today={todayIso()} unit={unit} />
    </>
  );
}
