import { DomainError } from '@/shared/domain/DomainError';
import { err, ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import type { RoutineInput } from '../dto';
import type { ExerciseRepository } from '../ports/ExerciseRepository';
import type { RoutineRepository } from '../ports/RoutineRepository';
import { buildRoutine } from './buildRoutine';

export class UpdateRoutine {
  constructor(
    private readonly deps: { routines: RoutineRepository; exercises: ExerciseRepository },
  ) {}

  async execute(
    userId: UserId,
    id: string,
    input: RoutineInput,
  ): Promise<Result<{ id: string }, DomainError>> {
    if (!(await this.deps.routines.findById(userId, id)))
      return err(DomainError.notFound('Rutina no encontrada'));
    const routine = await buildRoutine(this.deps.exercises, userId, id, input);
    if (!routine.ok) return routine;
    await this.deps.routines.save(routine.value);
    return ok({ id });
  }
}
