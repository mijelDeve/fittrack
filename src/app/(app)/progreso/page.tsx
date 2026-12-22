import type { Metadata } from 'next';
import Link from 'next/link';
import { getContainer, todayIso } from '@/composition-root';
import { RANGE_KEYS, type RangeKey } from '@/modules/progress';
import { MUSCLE_GROUP_LABELS, type MuscleGroup } from '@/modules/training';
import { ChartCard } from '@/ui/charts/ChartCard';
import {
  BodyWeightChart,
  CaloriesChart,
  ExerciseStrengthChart,
  ExerciseVolumeChart,
  MacrosChart,
  MuscleGroupChart,
  WeeklyBarChart,
} from '@/ui/charts/charts';
import { cn } from '@/ui/cn';
import { formatNumber, formatShortDate, yearOf } from '@/ui/format';
import { PageHeader } from '@/ui/PageHeader';
import { requireUser } from '../../_lib/session';
import { ExerciseSelect } from './_components/ExerciseSelect';

export const metadata: Metadata = { title: 'Progreso' };

const RANGE_LABELS: Record<RangeKey, string> = {
  '1M': '1M',
  '3M': '3M',
  '6M': '6M',
  '1A': '1A',
  TODO: 'Todo',
};
const signed = (n: number, d = 1) =>
  `${n > 0 ? '+' : n < 0 ? '−' : '±'}${formatNumber(Math.abs(n), d)}`;
const UUID = /^[0-9a-f-]{36}$/i;

export default async function ProgressPage({
  searchParams,
}: {
  searchParams: Promise<{ rango?: string; ejercicio?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const range = (RANGE_KEYS as readonly string[]).includes(params.rango ?? '')
    ? (params.rango as RangeKey)
    : '3M';
  const exerciseId = params.ejercicio && UUID.test(params.ejercicio) ? params.ejercicio : undefined;
  const { progress } = getContainer();
  const [weight, nutrition, training, exercise] = await Promise.all([
    progress.getBodyWeightStats.execute(user.userId, range),
    progress.getNutritionStats.execute(user.userId, range),
    progress.getTrainingStats.execute(user.userId, range),
    progress.getExerciseProgress.execute(user.userId, range, exerciseId),
  ]);
  const year = yearOf(todayIso());
  const unit = weight.unit;
  const weekly = weight.range.bucket === 'week';
  const periodLabel = (iso: string) =>
    weekly ? `Sem. ${formatShortDate(iso, year)}` : formatShortDate(iso, year);
  const sel = exercise.selected;

  return (
    <>
      <PageHeader title="Progreso" subtitle={weekly ? 'Datos agregados por semana' : undefined} />

      <nav
        aria-label="Rango de fechas"
        className="bg-bg/95 desk:static desk:mx-0 desk:px-0 sticky top-0 z-10 -mx-4 mb-4 px-4 py-2 backdrop-blur"
      >
        <ul className="bg-surface-2 grid grid-cols-5 gap-1 rounded-xl p-1">
          {RANGE_KEYS.map((k) => (
            <li key={k}>
              <Link
                href={`/progreso?rango=${k}${sel ? `&ejercicio=${sel.id}` : ''}`}
                scroll={false}
                aria-current={k === range ? 'true' : undefined}
                className={cn(
                  'pressable flex min-h-11 items-center justify-center rounded-lg text-sm font-semibold',
                  k === range ? 'bg-surface text-text shadow-sm' : 'text-muted hover:text-text',
                )}
              >
                {RANGE_LABELS[k]}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="desk:grid-cols-2 grid gap-4">
        <div className="desk:col-span-2">
          <ChartCard
            title="Peso corporal"
            value={weight.latest !== null ? `${formatNumber(weight.latest, 1)} ${unit}` : '—'}
            caption={
              weight.change !== null ? `${signed(weight.change)} ${unit} en el periodo` : undefined
            }
            empty={weight.points.length === 0}
            emptyText="Registra tu peso desde Inicio para ver la tendencia."
            table={{
              columns: [
                { key: 'date', label: weekly ? 'Semana' : 'Fecha' },
                {
                  key: 'weight',
                  label: weekly ? `Media (${unit})` : `Peso (${unit})`,
                  align: 'right',
                },
                ...(weekly
                  ? []
                  : [{ key: 'avg7', label: `Media 7 días (${unit})`, align: 'right' as const }]),
              ],
              rows: weight.points.map((p) => ({
                date: periodLabel(p.date),
                weight: formatNumber(p.weight, 2),
                avg7: p.avg7 !== null ? formatNumber(p.avg7, 2) : '—',
              })),
            }}
          >
            <BodyWeightChart
              points={weight.points}
              unit={unit}
              weekly={weekly}
              from={weight.range.from}
              to={weight.range.to}
              year={year}
            />
          </ChartCard>
        </div>

        <ChartCard
          title={weekly ? 'Calorías (media diaria por semana)' : 'Calorías diarias'}
          value={nutrition.average ? `${formatNumber(nutrition.average.kcal, 0)} kcal` : '—'}
          caption={
            nutrition.average
              ? `media por día registrado · objetivo ${formatNumber(nutrition.goals.kcal, 0)}`
              : undefined
          }
          empty={nutrition.days.length === 0}
          emptyText="Registra comidas en Nutrición para ver tus calorías."
          table={{
            columns: [
              { key: 'date', label: weekly ? 'Semana' : 'Fecha' },
              { key: 'kcal', label: 'kcal', align: 'right' },
            ],
            rows: nutrition.days.map((d) => ({
              date: periodLabel(d.date),
              kcal: formatNumber(d.kcal, 0),
            })),
          }}
        >
          <CaloriesChart
            days={nutrition.days}
            goal={nutrition.goals.kcal}
            weekly={weekly}
            year={year}
          />
        </ChartCard>

        <ChartCard
          title="Macros por día (g)"
          value={
            nutrition.split
              ? `${formatNumber(nutrition.split.protein, 0)} / ${formatNumber(nutrition.split.carbs, 0)} / ${formatNumber(nutrition.split.fat, 0)} %`
              : '—'
          }
          caption={
            nutrition.split ? 'reparto medio de kcal: proteína / carbohidratos / grasa' : undefined
          }
          empty={nutrition.days.length === 0}
          table={{
            columns: [
              { key: 'date', label: weekly ? 'Semana' : 'Fecha' },
              { key: 'protein', label: 'Proteína (g)', align: 'right' },
              { key: 'carbs', label: 'Carbohidratos (g)', align: 'right' },
              { key: 'fat', label: 'Grasa (g)', align: 'right' },
            ],
            rows: nutrition.days.map((d) => ({
              date: periodLabel(d.date),
              protein: formatNumber(d.protein, 0),
              carbs: formatNumber(d.carbs, 0),
              fat: formatNumber(d.fat, 0),
            })),
          }}
        >
          <MacrosChart days={nutrition.days} weekly={weekly} year={year} />
        </ChartCard>

        <ChartCard
          title="Entrenos por semana"
          value={`${formatNumber(training.averagePerWeek, 1)} / semana`}
          caption={`${training.totalWorkouts} entrenos en el periodo`}
          empty={training.totalWorkouts === 0}
          emptyText="Registra entrenos para ver tu constancia."
          table={{
            columns: [
              { key: 'week', label: 'Semana' },
              { key: 'workouts', label: 'Entrenos', align: 'right' },
            ],
            rows: training.weeks.map((w) => ({
              week: formatShortDate(w.week, year),
              workouts: w.workouts,
            })),
          }}
        >
          <WeeklyBarChart
            data={training.weeks}
            dataKey="workouts"
            label="Entrenos"
            unit=""
            year={year}
          />
        </ChartCard>

        <ChartCard
          title="Volumen semanal"
          value={`${formatNumber(training.totalVolume, 0)} ${unit}`}
          caption="volumen total en el periodo (reps × peso)"
          empty={training.totalWorkouts === 0}
          table={{
            columns: [
              { key: 'week', label: 'Semana' },
              { key: 'volume', label: `Volumen (${unit})`, align: 'right' },
            ],
            rows: training.weeks.map((w) => ({
              week: formatShortDate(w.week, year),
              volume: formatNumber(w.volume, 0),
            })),
          }}
        >
          <WeeklyBarChart
            data={training.weeks}
            dataKey="volume"
            label="Volumen"
            unit={unit}
            year={year}
          />
        </ChartCard>

        <div className="desk:col-span-2">
          <ChartCard
            title="Series por grupo muscular"
            value={`${training.muscleGroups.reduce((a, g) => a + g.sets, 0)} series`}
            empty={training.muscleGroups.length === 0}
            table={{
              columns: [
                { key: 'label', label: 'Grupo' },
                { key: 'sets', label: 'Series', align: 'right' },
              ],
              rows: training.muscleGroups.map((g) => ({
                label: MUSCLE_GROUP_LABELS[g.group as MuscleGroup] ?? g.group,
                sets: g.sets,
              })),
            }}
          >
            <MuscleGroupChart
              data={training.muscleGroups.map((g) => ({
                label: MUSCLE_GROUP_LABELS[g.group as MuscleGroup] ?? g.group,
                sets: g.sets,
              }))}
            />
          </ChartCard>
        </div>

        <div id="ejercicio" className="desk:col-span-2">
          <ChartCard
            title="Progreso por ejercicio"
            value={
              sel && sel.sessions.length > 0
                ? `${formatNumber(sel.bestE1rm, 1)} ${unit}`
                : undefined
            }
            caption={
              sel && sel.sessions.length > 0
                ? `mejor 1RM estimado · peso máximo ${formatNumber(sel.bestWeight, 1)} ${unit}`
                : undefined
            }
            empty={!sel || sel.sessions.length === 0}
            emptyText={
              sel
                ? 'Sin sesiones de este ejercicio en el periodo.'
                : 'Registra entrenos para ver tu progreso por ejercicio.'
            }
            table={
              sel
                ? {
                    columns: [
                      { key: 'date', label: 'Fecha' },
                      { key: 'e1rm', label: `1RM est. (${unit})`, align: 'right' },
                      { key: 'max', label: `Máx. (${unit})`, align: 'right' },
                      { key: 'volume', label: `Volumen (${unit})`, align: 'right' },
                      { key: 'pr', label: 'PR' },
                    ],
                    rows: sel.sessions.map((s) => ({
                      date: formatShortDate(s.date, year),
                      e1rm: formatNumber(s.e1rm, 1),
                      max: formatNumber(s.maxWeight, 1),
                      volume: formatNumber(s.volume, 0),
                      pr: s.pr ? 'Sí' : '',
                    })),
                  }
                : undefined
            }
          >
            {sel ? (
              <div className="flex flex-col gap-4">
                <ExerciseSelect exercises={exercise.exercises} selected={sel.id} range={range} />
                <ExerciseStrengthChart sessions={sel.sessions} unit={unit} year={year} />
                <div>
                  <h3 className="text-muted mb-1 text-sm font-medium">Volumen por sesión</h3>
                  <ExerciseVolumeChart sessions={sel.sessions} unit={unit} year={year} />
                </div>
              </div>
            ) : null}
          </ChartCard>
          {sel && sel.sessions.length === 0 && exercise.exercises.length > 1 ? (
            <div className="mt-2">
              <ExerciseSelect exercises={exercise.exercises} selected={sel.id} range={range} />
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}
