import { DomainError } from '@/shared/domain/DomainError';
import { err, ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import type { WorkoutRepository } from '../ports/WorkoutRepository';

export class DeleteWorkout {
  constructor(private readonly deps: { workouts: WorkoutRepository }) {}

  async execute(userId: UserId, id: string): Promise<Result<void, DomainError>> {
    const deleted = await this.deps.workouts.delete(userId, id);
    return deleted ? ok(undefined) : err(DomainError.notFound('Entreno no encontrado'));
  }
}
