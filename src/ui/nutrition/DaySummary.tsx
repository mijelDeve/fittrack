import type { GoalsDto, MacrosDto } from '@/modules/nutrition';
import { formatNumber } from '../format';
import { KcalRing } from './KcalRing';
import { MacroBar } from './MacroBar';

export function DaySummary({ totals, goals }: { totals: MacrosDto; goals: GoalsDto }) {
  return (
    <div className="flex flex-col items-center gap-4 min-[420px]:flex-row min-[420px]:items-center">
      <KcalRing consumed={totals.kcal} goal={goals.kcal} />
      <div className="flex w-full flex-col gap-3">
        <p className="tabular text-muted text-sm">
          <span className="text-text text-base font-semibold">{formatNumber(totals.kcal, 0)}</span>{' '}
          / {formatNumber(goals.kcal, 0)} kcal
        </p>
        <MacroBar macro="protein" value={totals.protein} goal={goals.protein} />
        <MacroBar macro="carbs" value={totals.carbs} goal={goals.carbs} />
        <MacroBar macro="fat" value={totals.fat} goal={goals.fat} />
      </div>
    </div>
  );
}
