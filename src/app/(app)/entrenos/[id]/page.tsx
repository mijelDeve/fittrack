import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getContainer, todayIso } from '@/composition-root';
import { formatLongDate, formatNumber } from '@/ui/format';
import { ChevronLeftIcon } from '@/ui/icons';
import { PageHeader } from '@/ui/PageHeader';
import { requireUser } from '../../../_lib/session';
import { getWeightUnit } from '../../_lib/preferences';
import { WorkoutEditor } from '../_components/WorkoutEditor';

export const metadata: Metadata = { title: 'Entreno' };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function WorkoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ repetido?: string }>;
}) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const user = await requireUser();
  const { training } = getContainer();
  const result = await training.getWorkout.execute(user.userId, id);
  if (!result.ok) notFound();
  const workout = result.value;
  const [exercises, history, unit] = await Promise.all([
    training.listExercises.execute(user.userId),
    training.getExerciseHistory.execute(
      user.userId,
      workout.exercises.map((e) => e.exerciseId),
      workout.id,
    ),
    getWeightUnit(user.userId),
  ]);
  const repeated = (await searchParams).repetido === '1';

  return (
    <>
      <Link
        href="/entrenos"
        className="text-muted hover:text-text mb-2 -ml-2 inline-flex min-h-11 items-center gap-1 px-2 text-sm"
      >
        <ChevronLeftIcon className="size-4" /> Entrenos
      </Link>
      <PageHeader
        title={workout.name ?? 'Entreno'}
        subtitle={`${formatLongDate(workout.date)} · ${formatNumber(workout.volume, 0)} ${unit} de volumen`}
      />
      {repeated ? (
        <p role="status" className="bg-accent-soft mb-4 rounded-2xl px-4 py-2 text-sm">
          Entreno repetido con la fecha de hoy. Ajusta los valores y guarda.
        </p>
      ) : null}
      <WorkoutEditor
        key={workout.id}
        workout={workout}
        exercises={exercises}
        initialHistory={history}
        today={todayIso()}
        unit={unit}
      />
    </>
  );
}
