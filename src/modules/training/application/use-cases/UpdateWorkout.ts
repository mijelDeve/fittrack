import { DomainError } from '@/shared/domain/DomainError';
import { err, ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import type { WorkoutInput } from '../dto';
import type { ExerciseRepository } from '../ports/ExerciseRepository';
import type { WorkoutRepository } from '../ports/WorkoutRepository';
import { buildWorkout } from './buildWorkout';

export class UpdateWorkout {
  constructor(
    private readonly deps: { workouts: WorkoutRepository; exercises: ExerciseRepository },
  ) {}

  async execute(
    userId: UserId,
    id: string,
    input: WorkoutInput,
  ): Promise<Result<{ id: string }, DomainError>> {
    if (!(await this.deps.workouts.findById(userId, id)))
      return err(DomainError.notFound('Entreno no encontrado'));
    const workout = await buildWorkout(this.deps.exercises, userId, id, input);
    if (!workout.ok) return workout;
    await this.deps.workouts.save(workout.value);
    return ok({ id });
  }
}
