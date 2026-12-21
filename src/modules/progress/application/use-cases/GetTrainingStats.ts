import type { Clock } from '@/shared/application/ports/Clock';
import { round } from '@/shared/domain/numbers';
import type { UserId } from '@/shared/domain/UserId';
import type { TrainingStatsDto } from '../dto';
import type { GoalsReader } from '../ports/GoalsReader';
import type { ChartQueries } from '../ports/ProgressQueries';
import { rangeFor, toRangeDto } from './rangeFor';

/** Entrenos y volumen por semana, y series por grupo muscular. */
export class GetTrainingStats {
  constructor(private readonly deps: { queries: ChartQueries; goals: GoalsReader; clock: Clock }) {}

  async execute(userId: UserId, rangeKey: string): Promise<TrainingStatsDto> {
    const range = await rangeFor(this.deps, userId, rangeKey);
    const [weeks, muscleGroups, goals] = await Promise.all([
      this.deps.queries.weeklyTraining(userId, range.from, range.to),
      this.deps.queries.setsByMuscleGroup(userId, range.from, range.to),
      this.deps.goals.getGoals(userId),
    ]);
    const totalWorkouts = weeks.reduce((a, w) => a + w.workouts, 0);
    return {
      range: toRangeDto(range),
      unit: goals.weightUnit,
      weeks,
      totalWorkouts,
      averagePerWeek: weeks.length > 0 ? round(totalWorkouts / weeks.length, 1) : 0,
      totalVolume: weeks.reduce((a, w) => a + w.volume, 0),
      muscleGroups,
    };
  }
}
