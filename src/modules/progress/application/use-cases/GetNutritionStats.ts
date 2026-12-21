import type { Clock } from '@/shared/application/ports/Clock';
import { round } from '@/shared/domain/numbers';
import type { UserId } from '@/shared/domain/UserId';
import type { MacroTotalsDto, NutritionStatsDto } from '../dto';
import type { GoalsReader } from '../ports/GoalsReader';
import type { ChartQueries } from '../ports/ProgressQueries';
import { rangeFor, toRangeDto } from './rangeFor';

/** Calorías y macros por día (o media diaria por semana), con medias y reparto en %. */
export class GetNutritionStats {
  constructor(private readonly deps: { queries: ChartQueries; goals: GoalsReader; clock: Clock }) {}

  async execute(userId: UserId, rangeKey: string): Promise<NutritionStatsDto> {
    const range = await rangeFor(this.deps, userId, rangeKey);
    const [days, goals] = await Promise.all([
      this.deps.queries.intakeSeries(userId, range.from, range.to, range.bucket),
      this.deps.goals.getGoals(userId),
    ]);
    let average: MacroTotalsDto | null = null;
    let split: NutritionStatsDto['split'] = null;
    if (days.length > 0) {
      const mean = (k: keyof MacroTotalsDto) =>
        days.reduce((acc, d) => acc + d[k], 0) / days.length;
      average = {
        kcal: round(mean('kcal'), 0),
        protein: round(mean('protein'), 1),
        carbs: round(mean('carbs'), 1),
        fat: round(mean('fat'), 1),
      };
      const p = average.protein * 4;
      const c = average.carbs * 4;
      const f = average.fat * 9;
      const total = p + c + f;
      if (total > 0)
        split = {
          protein: round((p / total) * 100, 0),
          carbs: round((c / total) * 100, 0),
          fat: round((f / total) * 100, 0),
        };
    }
    return { range: toRangeDto(range), goals, days, average, split };
  }
}
