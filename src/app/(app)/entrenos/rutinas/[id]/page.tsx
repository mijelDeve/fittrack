import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getContainer, todayIso } from '@/composition-root';
import { ChevronLeftIcon } from '@/ui/icons';
import { PageHeader } from '@/ui/PageHeader';
import { requireUser } from '../../../../_lib/session';
import { RoutineEditor } from '../../_components/RoutineEditor';

export const metadata: Metadata = { title: 'Rutina' };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function RoutinePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ creada?: string }>;
}) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const user = await requireUser();
  const { training } = getContainer();
  const [result, exercises] = await Promise.all([
    training.getRoutine.execute(user.userId, id),
    training.listExercises.execute(user.userId),
  ]);
  if (!result.ok) notFound();
  const routine = result.value;
  const created = (await searchParams).creada === '1';

  return (
    <>
      <Link
        href="/entrenos/rutinas"
        className="text-muted hover:text-text mb-2 -ml-2 inline-flex min-h-11 items-center gap-1 px-2 text-sm"
      >
        <ChevronLeftIcon className="size-4" /> Rutinas
      </Link>
      <PageHeader title={routine.name} subtitle="Rutina" />
      {created ? (
        <p role="status" className="bg-accent-soft mb-4 rounded-2xl px-4 py-2 text-sm">
          Rutina creada a partir del entreno. Ajusta el nombre, las series o las repeticiones si
          quieres.
        </p>
      ) : null}
      <RoutineEditor
        key={routine.id}
        routine={routine}
        exercises={exercises}
        currentYear={Number(todayIso().slice(0, 4))}
      />
    </>
  );
}
