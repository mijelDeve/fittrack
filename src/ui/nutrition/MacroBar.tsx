import { cn } from '../cn';
import { formatNumber } from '../format';

export const MACRO_META = {
  protein: { label: 'Proteína', abbr: 'Prot.', short: 'P', color: 'var(--protein)' },
  carbs: { label: 'Carbohidratos', abbr: 'Carbs', short: 'C', color: 'var(--carbs)' },
  fat: { label: 'Grasa', abbr: 'Grasa', short: 'G', color: 'var(--fat)' },
} as const;

export type MacroKey = keyof typeof MACRO_META;

/** Barra de progreso de un macro; se marca en ámbar si se pasa del objetivo. */
export function MacroBar({ macro, value, goal }: { macro: MacroKey; value: number; goal: number }) {
  const meta = MACRO_META[macro];
  const over = goal > 0 && value > goal;
  const pct = goal > 0 ? Math.min(100, (value / goal) * 100) : 0;
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
        <span className="flex items-center gap-1.5 font-medium">
          <span
            aria-hidden
            className="inline-block size-2.5 rounded-full"
            style={{ background: meta.color }}
          />
          {meta.label}
        </span>
        <span className={cn('tabular', over ? 'text-warn font-semibold' : 'text-muted')}>
          {formatNumber(value, 0)} / {formatNumber(goal, 0)} g{over ? ' · pasado' : ''}
        </span>
      </div>
      <div
        className="bg-surface-2 h-2.5 overflow-hidden rounded-full"
        role="progressbar"
        aria-label={meta.label}
        aria-valuemin={0}
        aria-valuemax={goal}
        aria-valuenow={Math.round(value)}
      >
        <div
          className="h-full rounded-full transition-[width] duration-300"
          style={{ width: `${pct}%`, background: over ? 'var(--warn)' : meta.color }}
        />
      </div>
    </div>
  );
}
