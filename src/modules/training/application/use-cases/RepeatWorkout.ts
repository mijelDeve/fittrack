import type { Clock } from '@/shared/application/ports/Clock';
import type { IdGenerator } from '@/shared/application/ports/IdGenerator';
import { DomainError } from '@/shared/domain/DomainError';
import { err, ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import type { WorkoutRepository } from '../ports/WorkoutRepository';

/** Crea un entreno nuevo con la fecha de hoy y los mismos ejercicios y series. */
export class RepeatWorkout {
  constructor(
    private readonly deps: { workouts: WorkoutRepository; ids: IdGenerator; clock: Clock },
  ) {}

  async execute(userId: UserId, workoutId: string): Promise<Result<{ id: string }, DomainError>> {
    const source = await this.deps.workouts.findById(userId, workoutId);
    if (!source) return err(DomainError.notFound('Entreno no encontrado'));
    const copy = source.repeat(this.deps.ids.next(), this.deps.clock.today());
    await this.deps.workouts.save(copy);
    return ok({ id: copy.id });
  }
}
