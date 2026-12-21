import type { Clock } from '@/shared/application/ports/Clock';
import { round } from '@/shared/domain/numbers';
import type { UserId } from '@/shared/domain/UserId';
import type { BodyWeightStatsDto } from '../dto';
import type { GoalsReader } from '../ports/GoalsReader';
import type { ChartQueries } from '../ports/ProgressQueries';
import { rangeFor, toRangeDto } from './rangeFor';

/** Serie de peso corporal (puntos diarios + media móvil de 7 días, o media semanal). */
export class GetBodyWeightStats {
  constructor(private readonly deps: { queries: ChartQueries; goals: GoalsReader; clock: Clock }) {}

  async execute(userId: UserId, rangeKey: string): Promise<BodyWeightStatsDto> {
    const range = await rangeFor(this.deps, userId, rangeKey);
    const [points, goals] = await Promise.all([
      this.deps.queries.bodyWeightSeries(userId, range.from, range.to, range.bucket),
      this.deps.goals.getGoals(userId),
    ]);
    const first = points[0];
    const last = points.at(-1);
    return {
      range: toRangeDto(range),
      unit: goals.weightUnit,
      points,
      latest: last?.weight ?? null,
      change: first && last && points.length > 1 ? round(last.weight - first.weight, 2) : null,
    };
  }
}
