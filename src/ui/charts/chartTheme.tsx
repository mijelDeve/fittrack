'use client';

import type { ReactNode } from 'react';
import { formatNumber, formatShortDate } from '../format';

export const CHART_HEIGHT = 220;

/** Ejes y cuadrícula recesivos: texto en colores de texto, nunca del color de la serie. */
export const axisProps = {
  tick: { fill: 'var(--muted)', fontSize: 12 },
  tickLine: false,
  axisLine: false,
} as const;

export const gridProps = { stroke: 'var(--grid)', vertical: false } as const;

export const SERIES = {
  primary: 'var(--series-1)',
  secondary: 'var(--series-2)',
  protein: 'var(--protein)',
  carbs: 'var(--carbs)',
  fat: 'var(--fat)',
} as const;

export const toTime = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
export const fromTime = (t: number) => new Date(t).toISOString().slice(0, 10);

export function dateTick(currentYear: number) {
  return (value: string | number) =>
    formatShortDate(typeof value === 'number' ? fromTime(value) : value, currentYear);
}

export interface TooltipRow {
  color: string;
  label: string;
  value: string;
}

/** Contenido del tooltip con superficie y tinta de texto del sistema. */
export function TooltipBox({ title, rows }: { title: ReactNode; rows: TooltipRow[] }) {
  return (
    <div className="border-border bg-surface rounded-xl border px-3 py-2 text-sm shadow-lg">
      <p className="mb-1 font-medium">{title}</p>
      {rows.map((r) => (
        <p key={r.label} className="tabular text-text flex items-center gap-2">
          <span
            aria-hidden
            className="inline-block size-2.5 rounded-full"
            style={{ background: r.color }}
          />
          <span className="text-muted">{r.label}</span>
          <span className="ml-auto pl-3 font-semibold">{r.value}</span>
        </p>
      ))}
    </div>
  );
}

export function Legend({
  items,
}: {
  items: Array<{ color: string; label: string; dashed?: boolean }>;
}) {
  return (
    <ul className="text-muted mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          {i.dashed ? (
            <span
              aria-hidden
              className="inline-block w-4 border-t-2 border-dashed"
              style={{ borderColor: i.color }}
            />
          ) : (
            <span
              aria-hidden
              className="inline-block size-2.5 rounded-full"
              style={{ background: i.color }}
            />
          )}
          {i.label}
        </li>
      ))}
    </ul>
  );
}

export const fmt = (n: number, d = 1) => formatNumber(n, d);

/** Etiquetas de eje compactas: 14k, 1.2M. */
export const compact = (n: number) =>
  Math.abs(n) >= 1_000_000
    ? `${formatNumber(n / 1_000_000, 1)}M`
    : Math.abs(n) >= 10_000
      ? `${formatNumber(n / 1000, 0)}k`
      : formatNumber(n, 0);
