import type { UserId } from '@/shared/domain/UserId';
import type { WorkoutPageDto } from '../dto';
import type { ExerciseRepository } from '../ports/ExerciseRepository';
import type { WorkoutRepository } from '../ports/WorkoutRepository';

export class ListWorkouts {
  constructor(
    private readonly deps: { workouts: WorkoutRepository; exercises: ExerciseRepository },
  ) {}

  async execute(userId: UserId, page: { limit: number; offset: number }): Promise<WorkoutPageDto> {
    const limit = Math.min(Math.max(page.limit, 1), 100);
    const offset = Math.max(page.offset, 0);
    const rows = await this.deps.workouts.listSummaries(userId, { limit: limit + 1, offset });
    const items = rows.slice(0, limit);
    const exercises = await this.deps.exercises.findByIds(userId, [
      ...new Set(items.flatMap((w) => w.exerciseIds)),
    ]);
    const names = new Map(exercises.map((e) => [e.id, e.name]));
    return {
      hasMore: rows.length > limit,
      items: items.map((w) => ({
        id: w.id,
        date: w.date.value,
        name: w.name,
        exerciseNames: w.exerciseIds.map((id) => names.get(id) ?? 'Ejercicio eliminado'),
        setCount: w.setCount,
        volume: w.volume,
      })),
    };
  }
}
