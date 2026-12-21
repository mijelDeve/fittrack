import type { Metadata } from 'next';
import Link from 'next/link';
import { getContainer } from '@/composition-root';
import { Card, CardTitle } from '@/ui/Card';
import { cn } from '@/ui/cn';
import {
  formatLongDate,
  formatNumber,
  formatShortDate,
  formatWeekdayInitial,
  yearOf,
} from '@/ui/format';
import { DaySummary } from '@/ui/nutrition/DaySummary';
import { requireUser } from '../_lib/session';
import { QuickActions } from './_components/QuickActions';

export const metadata: Metadata = { title: 'Inicio' };

function StatCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: React.ReactNode;
}) {
  return (
    <div className="border-border bg-surface rounded-2xl border p-4">
      <p className="text-muted text-sm">{label}</p>
      <p className="tabular mt-1 text-2xl font-bold">{value}</p>
      {detail ? <p className="tabular text-muted mt-0.5 text-sm">{detail}</p> : null}
    </div>
  );
}

export default async function DashboardPage() {
  const user = await requireUser();
  const d = await getContainer().progress.getDashboard.execute(user.userId);
  const unit = d.goals.weightUnit;
  const year = yearOf(d.today);
  const delta = d.lastWeight?.delta;

  return (
    <div className="flex flex-col gap-4">
      <header>
        <p className="text-muted text-sm">{formatLongDate(d.today)}</p>
        <h1 className="text-2xl font-bold tracking-tight">Hola, {user.username}</h1>
      </header>

      <Card>
        <CardTitle
          action={
            <Link href="/nutricion" className="text-accent text-sm hover:underline">
              Ver diario
            </Link>
          }
        >
          Hoy
        </CardTitle>
        <DaySummary totals={d.intake} goals={d.goals} />
      </Card>

      <QuickActions today={d.today} unit={unit} lastWeight={d.lastWeight?.weight} />

      <Card>
        <CardTitle>Esta semana</CardTitle>
        <ol className="grid grid-cols-7 gap-1 text-center" aria-label="Días entrenados esta semana">
          {d.week.map((day) => (
            <li key={day.date} className="flex flex-col items-center gap-1">
              <span className={cn('text-xs', day.isToday ? 'text-text font-bold' : 'text-muted')}>
                {formatWeekdayInitial(day.date)}
              </span>
              <span
                className={cn(
                  'flex size-9 items-center justify-center rounded-full text-sm font-semibold',
                  day.trained ? 'bg-accent text-accent-fg' : 'bg-surface-2 text-muted',
                  day.isToday && !day.trained && 'ring-accent ring-2',
                  day.isFuture && 'opacity-50',
                )}
                aria-label={`${formatShortDate(day.date, year)}: ${day.trained ? 'entrenado' : 'sin entreno'}`}
              >
                {Number(day.date.slice(8))}
              </span>
            </li>
          ))}
        </ol>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <StatCard label="Entrenos esta semana" value={String(d.workoutsThisWeek)} />
        <StatCard label="Volumen semanal" value={`${formatNumber(d.weeklyVolume, 0)} ${unit}`} />
        <StatCard
          label="Último peso"
          value={d.lastWeight ? `${formatNumber(d.lastWeight.weight, 1)} ${unit}` : '—'}
          detail={
            d.lastWeight ? (
              <>
                {formatShortDate(d.lastWeight.date, year)}
                {delta !== null && delta !== undefined ? (
                  <span>
                    {' '}
                    · {delta > 0 ? '+' : delta < 0 ? '−' : '±'}
                    {formatNumber(Math.abs(delta), 1)} {unit}
                  </span>
                ) : null}
              </>
            ) : (
              'Sin registros'
            )
          }
        />
        <StatCard
          label="Días de racha"
          value={String(d.streak)}
          detail={d.streak === 1 ? 'día con actividad' : 'días con actividad'}
        />
      </div>
    </div>
  );
}
