import type { Metadata } from 'next';
import Link from 'next/link';
import { getContainer } from '@/composition-root';
import { buttonClass } from '@/ui/Button';
import { EmptyState } from '@/ui/EmptyState';
import { ChevronRightIcon, PlayIcon, PlusIcon } from '@/ui/icons';
import { PageHeader } from '@/ui/PageHeader';
import { requireUser } from '../../../_lib/session';
import { TrainingTabs } from '../_components/TrainingTabs';

export const metadata: Metadata = { title: 'Rutinas' };

export default async function RoutinesPage() {
  const user = await requireUser();
  const routines = await getContainer().training.listRoutines.execute(user.userId);

  return (
    <>
      <PageHeader
        title="Entrenos"
        action={
          <Link href="/entrenos/rutinas/nueva" className={buttonClass('primary', 'sm')}>
            <PlusIcon className="size-5" /> Nueva rutina
          </Link>
        }
      />
      <TrainingTabs current="rutinas" />
      {routines.length === 0 ? (
        <EmptyState
          title="Aún no tienes rutinas"
          description="Una rutina es una plantilla con tus ejercicios, series y repeticiones. Empieza un entreno desde ella con un toque."
          action={
            <Link href="/entrenos/rutinas/nueva" className={buttonClass()}>
              Crear rutina
            </Link>
          }
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {routines.map((r) => (
            <li
              key={r.id}
              className="border-border bg-surface flex items-stretch overflow-hidden rounded-2xl border"
            >
              <Link
                href={`/entrenos/rutinas/${r.id}`}
                aria-label={`Editar rutina ${r.name}`}
                className="hover:bg-surface-2 press-surface flex min-w-0 flex-1 items-center gap-3 p-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-lg font-semibold">{r.name}</p>
                  <p className="text-muted truncate text-sm">
                    {r.exerciseNames.length > 0 ? r.exerciseNames.join(' · ') : 'Sin ejercicios'}
                  </p>
                  <p className="tabular mt-1 text-sm">
                    {r.exerciseNames.length}{' '}
                    {r.exerciseNames.length === 1 ? 'ejercicio' : 'ejercicios'} · {r.setCount}{' '}
                    {r.setCount === 1 ? 'serie' : 'series'}
                  </p>
                </div>
                <ChevronRightIcon className="text-muted size-5 shrink-0" />
              </Link>
              {r.exerciseNames.length > 0 ? (
                <Link
                  href={`/entrenos/nuevo?rutina=${r.id}`}
                  aria-label={`Empezar entreno con ${r.name}`}
                  className="border-border text-accent hover:bg-accent-soft press-surface flex w-20 shrink-0 flex-col items-center justify-center gap-1 border-l text-xs font-semibold"
                >
                  <PlayIcon className="size-6" />
                  Empezar
                </Link>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
