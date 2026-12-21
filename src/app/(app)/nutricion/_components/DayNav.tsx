'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { buttonClass } from '@/ui/Button';
import { addDaysIso, relativeDayLabel } from '@/ui/format';
import { ChevronLeftIcon, ChevronRightIcon } from '@/ui/icons';

/** Navegación por día: anterior / siguiente / selector de fecha, con «Hoy» y «Ayer». */
export function DayNav({
  date,
  today,
  basePath,
}: {
  date: string;
  today: string;
  basePath: string;
}) {
  const router = useRouter();
  const href = (d: string) => (d === today ? basePath : `${basePath}?fecha=${d}`);
  return (
    <div className="mb-4 flex items-center gap-2">
      <Link
        href={href(addDaysIso(date, -1))}
        className={buttonClass('secondary', 'icon')}
        aria-label="Día anterior"
      >
        <ChevronLeftIcon className="size-5" />
      </Link>
      <label className="bg-surface-2 relative flex min-h-11 flex-1 items-center justify-center rounded-xl px-3 text-center font-semibold">
        <span>{relativeDayLabel(date, today)}</span>
        <input
          type="date"
          value={date}
          max="2200-12-31"
          aria-label="Elegir fecha"
          onChange={(e) => e.target.value && router.push(href(e.target.value))}
          className="absolute inset-0 cursor-pointer opacity-0"
        />
      </label>
      <Link
        href={href(addDaysIso(date, 1))}
        className={buttonClass('secondary', 'icon')}
        aria-label="Día siguiente"
      >
        <ChevronRightIcon className="size-5" />
      </Link>
      {date !== today ? (
        <Link href={basePath} className={buttonClass('ghost', 'sm')}>
          Hoy
        </Link>
      ) : null}
    </div>
  );
}
