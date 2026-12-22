import type { Metadata } from 'next';
import Link from 'next/link';
import { getContainer, todayIso } from '@/composition-root';
import { buttonClass } from '@/ui/Button';
import { EmptyState } from '@/ui/EmptyState';
import { formatNumber, formatShortDate, relativeDayLabel, yearOf } from '@/ui/format';
import { ChevronRightIcon, PlusIcon } from '@/ui/icons';
import { PageHeader } from '@/ui/PageHeader';
import { requireUser } from '../../_lib/session';
import { getWeightUnit } from '../_lib/preferences';
import { TrainingTabs } from './_components/TrainingTabs';

export const metadata: Metadata = { title: 'Entrenos' };

const PAGE_SIZE = 20;

export default async function WorkoutsPage({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string }>;
}) {
  const user = await requireUser();
  const page = Math.max(1, Math.min(50, Number((await searchParams).pagina) || 1));
  const [{ items, hasMore }, unit] = await Promise.all([
    getContainer().training.listWorkouts.execute(user.userId, {
      limit: page * PAGE_SIZE,
      offset: 0,
    }),
    getWeightUnit(user.userId),
  ]);
  const today = todayIso();
  const year = yearOf(today);

  return (
    <>
      <PageHeader
        title="Entrenos"
        action={
          <Link href="/entrenos/nuevo" className={buttonClass('primary', 'sm')}>
            <PlusIcon className="size-5" /> Nuevo
          </Link>
        }
      />
      <TrainingTabs current="historial" />
      {items.length === 0 ? (
        <EmptyState
          title="Aún no hay entrenos"
          description="Registra tu primera sesión: ejercicios, series, peso y RPE."
          action={
            <Link href="/entrenos/nuevo" className={buttonClass()}>
              Nuevo entreno
            </Link>
          }
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((w) => {
            const rel = relativeDayLabel(w.date, today);
            return (
              <li key={w.id}>
                <Link
                  href={`/entrenos/${w.id}`}
                  className="border-border bg-surface hover:border-accent press-surface flex items-center gap-3 rounded-2xl border p-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-muted text-sm">
                      {rel === 'Hoy' || rel === 'Ayer' ? rel : formatShortDate(w.date, year)}
                    </p>
                    <p className="truncate text-lg font-semibold">{w.name ?? 'Entreno'}</p>
                    <p className="text-muted truncate text-sm">{w.exerciseNames.join(' · ')}</p>
                    <p className="tabular mt-1 text-sm">
                      {w.setCount} {w.setCount === 1 ? 'serie' : 'series'} ·{' '}
                      {formatNumber(w.volume, 0)} {unit} de volumen
                    </p>
                  </div>
                  <ChevronRightIcon className="text-muted size-5 shrink-0" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {hasMore ? (
        <div className="mt-4 flex justify-center">
          <Link
            href={`/entrenos?pagina=${page + 1}`}
            scroll={false}
            className={buttonClass('secondary')}
          >
            Cargar más
          </Link>
        </div>
      ) : null}
    </>
  );
}
