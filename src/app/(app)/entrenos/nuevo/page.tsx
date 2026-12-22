import type { Metadata } from 'next';
import Link from 'next/link';
import { getContainer, todayIso } from '@/composition-root';
import { PlayIcon } from '@/ui/icons';
import { PageHeader } from '@/ui/PageHeader';
import { requireUser } from '../../../_lib/session';
import { getWeightUnit } from '../../_lib/preferences';
import { WorkoutEditor } from '../_components/WorkoutEditor';

export const metadata: Metadata = { title: 'Nuevo entreno' };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function NewWorkoutPage({
  searchParams,
}: {
  searchParams: Promise<{ rutina?: string }>;
}) {
  const user = await requireUser();
  const { training } = getContainer();
  const routineId = (await searchParams).rutina;
  const [exercises, unit, routineResult, routines] = await Promise.all([
    training.listExercises.execute(user.userId),
    getWeightUnit(user.userId),
    routineId && UUID.test(routineId)
      ? training.getRoutine.execute(user.userId, routineId)
      : Promise.resolve(null),
    training.listRoutines.execute(user.userId),
  ]);
  // Una rutina que no existe (o vacía) se ignora: queda un entreno en blanco
  const routine =
    routineResult?.ok && routineResult.value.exercises.length > 0 ? routineResult.value : undefined;
  const history = routine
    ? await training.getExerciseHistory.execute(
        user.userId,
        routine.exercises.map((e) => e.exerciseId),
      )
    : {};
  const startable = routines.filter((r) => r.exerciseNames.length > 0);

  return (
    <>
      <PageHeader
        title="Nuevo entreno"
        subtitle={routine ? `Rutina: ${routine.name}` : undefined}
      />
      {!routine && startable.length > 0 ? (
        <nav aria-label="Empezar desde una rutina" className="mb-4">
          <p className="text-muted mb-2 text-sm font-medium">Empezar desde una rutina</p>
          <ul className="desk:mx-0 desk:flex-wrap desk:px-0 -mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-1">
            {startable.map((r) => (
              <li key={r.id} className="shrink-0">
                <Link
                  href={`/entrenos/nuevo?rutina=${r.id}`}
                  className="border-border bg-surface hover:border-accent pressable inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium whitespace-nowrap"
                >
                  <PlayIcon className="text-accent size-4" />
                  {r.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
      <WorkoutEditor
        key={routine?.id ?? 'nuevo'}
        routine={routine}
        exercises={exercises}
        initialHistory={history}
        today={todayIso()}
        unit={unit}
      />
    </>
  );
}
