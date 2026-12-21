import type { Clock } from '@/shared/application/ports/Clock';
import type { UserId } from '@/shared/domain/UserId';
import { markSessionRecords } from '../../domain/records';
import type { ExerciseProgressDto } from '../dto';
import type { GoalsReader } from '../ports/GoalsReader';
import type { ChartQueries } from '../ports/ProgressQueries';
import { rangeFor } from './rangeFor';

/** Progreso de un ejercicio: 1RM estimado y peso máximo por sesión, volumen y PRs. */
export class GetExerciseProgress {
  constructor(private readonly deps: { queries: ChartQueries; goals: GoalsReader; clock: Clock }) {}

  async execute(
    userId: UserId,
    rangeKey: string,
    exerciseId?: string,
  ): Promise<ExerciseProgressDto> {
    const { queries } = this.deps;
    const [exercises, goals] = await Promise.all([
      queries.exercisesWithHistory(userId),
      this.deps.goals.getGoals(userId),
    ]);
    const chosen = exercises.find((e) => e.id === exerciseId) ?? exercises[0];
    if (!chosen) return { unit: goals.weightUnit, exercises, selected: null };

    const range = await rangeFor(this.deps, userId, rangeKey);
    // Los PRs se calculan con todo el historial y después se recorta al rango
    const sessions = markSessionRecords(await queries.exerciseSessions(userId, chosen.id)).filter(
      (s) => s.date >= range.from.value && s.date <= range.to.value,
    );
    return {
      unit: goals.weightUnit,
      exercises,
      selected: {
        id: chosen.id,
        name: chosen.name,
        sessions,
        bestWeight: Math.max(0, ...sessions.map((s) => s.maxWeight)),
        bestE1rm: Math.max(0, ...sessions.map((s) => s.e1rm)),
      },
    };
  }
}
