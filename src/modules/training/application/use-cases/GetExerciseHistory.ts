import type { UserId } from '@/shared/domain/UserId';
import type { ExerciseHistoryDto } from '../dto';
import type { WorkoutRepository } from '../ports/WorkoutRepository';

/** «Última vez» y récords de varios ejercicios, para el editor de entrenos. */
export class GetExerciseHistory {
  constructor(private readonly deps: { workouts: WorkoutRepository }) {}

  async execute(
    userId: UserId,
    exerciseIds: readonly string[],
    excludeWorkoutId?: string,
  ): Promise<Record<string, ExerciseHistoryDto>> {
    const ids = [...new Set(exerciseIds)].slice(0, 100);
    if (ids.length === 0) return {};
    const [last, records] = await Promise.all([
      this.deps.workouts.lastPerformances(userId, ids, excludeWorkoutId),
      this.deps.workouts.personalRecords(userId, ids, excludeWorkoutId),
    ]);
    const result: Record<string, ExerciseHistoryDto> = {};
    for (const id of ids) {
      const l = last.get(id);
      result[id] = {
        last: l
          ? {
              date: l.date.value,
              sets: l.sets.map((s) => ({ reps: s.reps, weight: s.weight, rpe: s.rpe })),
            }
          : null,
        record: records.get(id) ?? null,
      };
    }
    return result;
  }
}
