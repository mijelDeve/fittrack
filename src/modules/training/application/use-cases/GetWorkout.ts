import { DomainError } from '@/shared/domain/DomainError';
import { err, ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import type { WorkoutDto } from '../dto';
import type { ExerciseRepository } from '../ports/ExerciseRepository';
import type { WorkoutRepository } from '../ports/WorkoutRepository';
import { toWorkoutDto } from './mappers';

export class GetWorkout {
  constructor(
    private readonly deps: { workouts: WorkoutRepository; exercises: ExerciseRepository },
  ) {}

  async execute(userId: UserId, id: string): Promise<Result<WorkoutDto, DomainError>> {
    const workout = await this.deps.workouts.findById(userId, id);
    if (!workout) return err(DomainError.notFound('Entreno no encontrado'));
    const exercises = await this.deps.exercises.findByIds(userId, workout.exerciseIds());
    return ok(toWorkoutDto(workout, new Map(exercises.map((e) => [e.id, e]))));
  }
}
