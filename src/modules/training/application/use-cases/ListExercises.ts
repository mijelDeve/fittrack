import type { UserId } from '@/shared/domain/UserId';
import type { ExerciseDto } from '../dto';
import type { ExerciseRepository } from '../ports/ExerciseRepository';
import type { WorkoutRepository } from '../ports/WorkoutRepository';
import { toExerciseDto } from './exerciseMappers';

/** Ejercicios del usuario ordenados por uso reciente y después por nombre. */
export class ListExercises {
  constructor(
    private readonly deps: { exercises: ExerciseRepository; workouts: WorkoutRepository },
  ) {}

  async execute(userId: UserId): Promise<ExerciseDto[]> {
    const [exercises, usage] = await Promise.all([
      this.deps.exercises.list(userId),
      this.deps.workouts.exerciseUsage(userId),
    ]);
    return exercises
      .map((e) => toExerciseDto(e, usage.get(e.id)))
      .sort((a, b) => {
        if (a.lastUsed !== b.lastUsed) return (b.lastUsed ?? '').localeCompare(a.lastUsed ?? '');
        return a.name.localeCompare(b.name, 'es');
      });
  }
}
