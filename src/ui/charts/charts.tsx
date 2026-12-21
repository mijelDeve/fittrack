'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { BodyWeightPointDto, ExerciseSessionDto, IntakePointDto } from '@/modules/progress';
import { formatShortDate } from '../format';
import {
  axisProps,
  CHART_HEIGHT,
  compact,
  dateTick,
  fmt,
  fromTime,
  gridProps,
  Legend,
  SERIES,
  toTime,
  TooltipBox,
} from './chartTheme';

const BAR_RADIUS: [number, number, number, number] = [4, 4, 0, 0];
const cursor = { fill: 'var(--surface-2)' };

type TooltipProps<T> = { active?: boolean; payload?: ReadonlyArray<{ payload?: T }> };

/** Peso corporal: puntos diarios + media móvil de 7 días sobre un eje temporal real. */
export function BodyWeightChart({
  points,
  unit,
  weekly,
  from,
  to,
  year,
}: {
  points: BodyWeightPointDto[];
  unit: string;
  weekly: boolean;
  from: string;
  to: string;
  year: number;
}) {
  const data = points.map((p) => ({ ...p, t: toTime(p.date) }));
  return (
    <>
      {weekly ? null : (
        <Legend
          items={[
            { color: SERIES.secondary, label: 'Peso diario' },
            { color: SERIES.primary, label: 'Media 7 días' },
          ]}
        />
      )}
      <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
        <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
          <CartesianGrid {...gridProps} />
          <XAxis
            dataKey="t"
            type="number"
            scale="time"
            domain={[toTime(from), toTime(to)]}
            tickFormatter={dateTick(year)}
            minTickGap={24}
            {...axisProps}
          />
          <YAxis
            domain={['auto', 'auto']}
            allowDecimals={false}
            width={44}
            tickFormatter={compact}
            {...axisProps}
          />
          <Tooltip
            cursor={{ stroke: 'var(--border)' }}
            content={({ active, payload }: TooltipProps<(typeof data)[number]>) => {
              const p = active ? payload?.[0]?.payload : undefined;
              if (!p) return null;
              return (
                <TooltipBox
                  title={
                    weekly
                      ? `Semana del ${formatShortDate(p.date, year)}`
                      : formatShortDate(p.date, year)
                  }
                  rows={[
                    {
                      color: SERIES.secondary,
                      label: weekly ? 'Media semanal' : 'Peso',
                      value: `${fmt(p.weight, 1)} ${unit}`,
                    },
                    ...(p.avg7 !== null
                      ? [
                          {
                            color: SERIES.primary,
                            label: 'Media 7 días',
                            value: `${fmt(p.avg7, 1)} ${unit}`,
                          },
                        ]
                      : []),
                  ]}
                />
              );
            }}
          />
          {weekly ? (
            <Line
              dataKey="weight"
              stroke={SERIES.primary}
              strokeWidth={2}
              dot={{ r: 4, fill: SERIES.primary, stroke: 'var(--surface)', strokeWidth: 2 }}
              isAnimationActive={false}
            />
          ) : (
            <>
              <Scatter
                dataKey="weight"
                fill={SERIES.secondary}
                stroke="var(--surface)"
                strokeWidth={2}
                isAnimationActive={false}
              />
              <Line
                dataKey="avg7"
                stroke={SERIES.primary}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
                isAnimationActive={false}
              />
            </>
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </>
  );
}

/** Calorías por día en barras con el objetivo como línea discontinua. */
export function CaloriesChart({
  days,
  goal,
  weekly,
  year,
}: {
  days: IntakePointDto[];
  goal: number;
  weekly: boolean;
  year: number;
}) {
  return (
    <>
      <Legend
        items={[
          { color: SERIES.primary, label: weekly ? 'Media diaria de la semana' : 'kcal del día' },
          { color: 'var(--muted)', label: 'Objetivo', dashed: true },
        ]}
      />
      <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
        <BarChart data={days} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="date" tickFormatter={dateTick(year)} minTickGap={24} {...axisProps} />
          <YAxis width={44} tickFormatter={compact} {...axisProps} />
          <Tooltip
            cursor={cursor}
            content={({ active, payload }: TooltipProps<IntakePointDto>) => {
              const p = active ? payload?.[0]?.payload : undefined;
              if (!p) return null;
              return (
                <TooltipBox
                  title={
                    weekly
                      ? `Semana del ${formatShortDate(p.date, year)}`
                      : formatShortDate(p.date, year)
                  }
                  rows={[
                    { color: SERIES.primary, label: 'Calorías', value: `${fmt(p.kcal, 0)} kcal` },
                    { color: 'var(--muted)', label: 'Objetivo', value: `${fmt(goal, 0)} kcal` },
                  ]}
                />
              );
            }}
          />
          <ReferenceLine
            y={goal}
            stroke="var(--muted)"
            strokeDasharray="5 4"
            strokeWidth={1.5}
            ifOverflow="extendDomain"
          />
          <Bar
            dataKey="kcal"
            fill={SERIES.primary}
            radius={BAR_RADIUS}
            maxBarSize={28}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </>
  );
}

const MACROS = [
  { key: 'protein', label: 'Proteína', color: SERIES.protein },
  { key: 'carbs', label: 'Carbohidratos', color: SERIES.carbs },
  { key: 'fat', label: 'Grasa', color: SERIES.fat },
] as const;

/** Macros por día en barras apiladas (gramos). Cada macro conserva siempre su color. */
export function MacrosChart({
  days,
  weekly,
  year,
}: {
  days: IntakePointDto[];
  weekly: boolean;
  year: number;
}) {
  return (
    <>
      <Legend items={MACRO_LEGEND} />
      <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
        <BarChart data={days} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="date" tickFormatter={dateTick(year)} minTickGap={24} {...axisProps} />
          <YAxis width={44} tickFormatter={compact} {...axisProps} />
          <Tooltip
            cursor={cursor}
            content={({ active, payload }: TooltipProps<IntakePointDto>) => {
              const p = active ? payload?.[0]?.payload : undefined;
              if (!p) return null;
              return (
                <TooltipBox
                  title={
                    weekly
                      ? `Semana del ${formatShortDate(p.date, year)}`
                      : formatShortDate(p.date, year)
                  }
                  rows={MACROS.map((m) => ({
                    color: m.color,
                    label: m.label,
                    value: `${fmt(p[m.key], 0)} g`,
                  }))}
                />
              );
            }}
          />
          {MACROS.map((m, i) => (
            <Bar
              key={m.key}
              dataKey={m.key}
              stackId="macros"
              fill={m.color}
              stroke="var(--surface)"
              strokeWidth={1}
              radius={i === MACROS.length - 1 ? BAR_RADIUS : 0}
              maxBarSize={28}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </>
  );
}
const MACRO_LEGEND = MACROS.map((m) => ({ color: m.color, label: m.label }));

/** Barras de una sola serie por semana (entrenos o volumen). */
export function WeeklyBarChart({
  data,
  dataKey,
  label,
  unit,
  year,
  decimals = 0,
}: {
  data: Array<{ week: string; workouts: number; volume: number }>;
  dataKey: 'workouts' | 'volume';
  label: string;
  unit: string;
  year: number;
  decimals?: number;
}) {
  // Un solo formato en todo el eje: si algún valor llega a 10 000, todas las marcas van en miles
  const useThousands = Math.max(0, ...data.map((d) => d[dataKey])) >= 10_000;
  return (
    <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey="week" tickFormatter={dateTick(year)} minTickGap={24} {...axisProps} />
        <YAxis
          width={44}
          allowDecimals={false}
          tickFormatter={
            useThousands ? (v: number) => (v === 0 ? '0' : `${fmt(v / 1000, 1)}k`) : compact
          }
          {...axisProps}
        />
        <Tooltip
          cursor={cursor}
          content={({
            active,
            payload,
          }: TooltipProps<{ week: string; workouts: number; volume: number }>) => {
            const p = active ? payload?.[0]?.payload : undefined;
            if (!p) return null;
            return (
              <TooltipBox
                title={`Semana del ${formatShortDate(p.week, year)}`}
                rows={[
                  {
                    color: SERIES.primary,
                    label,
                    value: `${fmt(p[dataKey], decimals)}${unit ? ` ${unit}` : ''}`,
                  },
                ]}
              />
            );
          }}
        />
        <Bar
          dataKey={dataKey}
          fill={SERIES.primary}
          radius={BAR_RADIUS}
          maxBarSize={28}
          isAnimationActive={false}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Series por grupo muscular en barras horizontales. */
export function MuscleGroupChart({ data }: { data: Array<{ label: string; sets: number }> }) {
  const height = Math.max(120, data.length * 36 + 24);
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }}>
        <CartesianGrid stroke="var(--grid)" horizontal={false} />
        <XAxis type="number" allowDecimals={false} {...axisProps} />
        <YAxis
          type="category"
          dataKey="label"
          width={104}
          {...axisProps}
          tick={{ fill: 'var(--text)', fontSize: 13 }}
        />
        <Tooltip
          cursor={cursor}
          content={({ active, payload }: TooltipProps<{ label: string; sets: number }>) => {
            const p = active ? payload?.[0]?.payload : undefined;
            return p ? (
              <TooltipBox
                title={p.label}
                rows={[{ color: SERIES.primary, label: 'Series', value: String(p.sets) }]}
              />
            ) : null;
          }}
        />
        <Bar
          dataKey="sets"
          fill={SERIES.primary}
          radius={[0, 4, 4, 0]}
          barSize={20}
          isAnimationActive={false}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

/** 1RM estimado y peso máximo por sesión (misma unidad, un solo eje). Los PRs se destacan. */
export function ExerciseStrengthChart({
  sessions,
  unit,
  year,
}: {
  sessions: ExerciseSessionDto[];
  unit: string;
  year: number;
}) {
  const data = sessions.map((s) => ({ ...s, t: toTime(s.date) }));
  const prDot = (color: string) =>
    function Dot(props: { cx?: number; cy?: number; payload?: ExerciseSessionDto }) {
      const { cx, cy, payload } = props;
      if (cx === undefined || cy === undefined || !payload) return <g />;
      return payload.pr ? (
        <circle cx={cx} cy={cy} r={6} fill="var(--warn)" stroke="var(--surface)" strokeWidth={2} />
      ) : (
        <circle cx={cx} cy={cy} r={4} fill={color} stroke="var(--surface)" strokeWidth={2} />
      );
    };
  return (
    <>
      <Legend
        items={[
          { color: SERIES.primary, label: '1RM estimado' },
          { color: SERIES.secondary, label: 'Peso máximo' },
          { color: 'var(--warn)', label: 'Récord (PR)' },
        ]}
      />
      <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
        <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
          <CartesianGrid {...gridProps} />
          <XAxis
            dataKey="t"
            type="number"
            scale="time"
            domain={['dataMin - 86400000', 'dataMax + 86400000']}
            tickFormatter={(v: number) => formatShortDate(fromTime(v), year)}
            minTickGap={24}
            {...axisProps}
          />
          <YAxis width={44} domain={['auto', 'auto']} tickFormatter={compact} {...axisProps} />
          <Tooltip
            cursor={{ stroke: 'var(--border)' }}
            content={({ active, payload }: TooltipProps<ExerciseSessionDto>) => {
              const p = active ? payload?.[0]?.payload : undefined;
              if (!p) return null;
              return (
                <TooltipBox
                  title={`${formatShortDate(p.date, year)}${p.pr ? ' · PR' : ''}`}
                  rows={[
                    {
                      color: SERIES.primary,
                      label: '1RM estimado',
                      value: `${fmt(p.e1rm, 1)} ${unit}`,
                    },
                    {
                      color: SERIES.secondary,
                      label: 'Peso máximo',
                      value: `${fmt(p.maxWeight, 1)} ${unit}`,
                    },
                  ]}
                />
              );
            }}
          />
          <Line
            dataKey="maxWeight"
            stroke={SERIES.secondary}
            strokeWidth={2}
            dot={prDot(SERIES.secondary)}
            isAnimationActive={false}
          />
          <Line
            dataKey="e1rm"
            stroke={SERIES.primary}
            strokeWidth={2}
            dot={prDot(SERIES.primary)}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </>
  );
}

/** Volumen por sesión de un ejercicio. */
export function ExerciseVolumeChart({
  sessions,
  unit,
  year,
}: {
  sessions: ExerciseSessionDto[];
  unit: string;
  year: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={sessions} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey="date" tickFormatter={dateTick(year)} minTickGap={24} {...axisProps} />
        <YAxis width={44} tickFormatter={compact} {...axisProps} />
        <Tooltip
          cursor={cursor}
          content={({ active, payload }: TooltipProps<ExerciseSessionDto>) => {
            const p = active ? payload?.[0]?.payload : undefined;
            if (!p) return null;
            return (
              <TooltipBox
                title={`${formatShortDate(p.date, year)}${p.pr ? ' · PR' : ''}`}
                rows={[
                  { color: SERIES.primary, label: 'Volumen', value: `${fmt(p.volume, 0)} ${unit}` },
                ]}
              />
            );
          }}
        />
        <Bar
          dataKey="volume"
          fill={SERIES.primary}
          radius={BAR_RADIUS}
          maxBarSize={28}
          isAnimationActive={false}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
