import type { Metadata } from 'next';
import Link from 'next/link';
import { getContainer, todayIso } from '@/composition-root';
import { ChevronLeftIcon } from '@/ui/icons';
import { PageHeader } from '@/ui/PageHeader';
import { requireUser } from '../../../../_lib/session';
import { RoutineEditor } from '../../_components/RoutineEditor';

export const metadata: Metadata = { title: 'Nueva rutina' };

export default async function NewRoutinePage() {
  const user = await requireUser();
  const exercises = await getContainer().training.listExercises.execute(user.userId);
  return (
    <>
      <Link
        href="/entrenos/rutinas"
        className="text-muted hover:text-text mb-2 -ml-2 inline-flex min-h-11 items-center gap-1 px-2 text-sm"
      >
        <ChevronLeftIcon className="size-4" /> Rutinas
      </Link>
      <PageHeader title="Nueva rutina" />
      <RoutineEditor exercises={exercises} currentYear={Number(todayIso().slice(0, 4))} />
    </>
  );
}
