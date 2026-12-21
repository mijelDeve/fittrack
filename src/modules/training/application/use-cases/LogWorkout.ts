import type { IdGenerator } from '@/shared/application/ports/IdGenerator';
import type { DomainError } from '@/shared/domain/DomainError';
import { ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import type { WorkoutInput } from '../dto';
import type { ExerciseRepository } from '../ports/ExerciseRepository';
import type { WorkoutRepository } from '../ports/WorkoutRepository';
import { buildWorkout } from './buildWorkout';

export class LogWorkout {
  constructor(
    private readonly deps: {
      workouts: WorkoutRepository;
      exercises: ExerciseRepository;
      ids: IdGenerator;
    },
  ) {}

  async execute(userId: UserId, input: WorkoutInput): Promise<Result<{ id: string }, DomainError>> {
    const workout = await buildWorkout(this.deps.exercises, userId, this.deps.ids.next(), input);
    if (!workout.ok) return workout;
    await this.deps.workouts.save(workout.value);
    return ok({ id: workout.value.id });
  }
}
