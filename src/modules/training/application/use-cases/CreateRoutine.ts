import type { IdGenerator } from '@/shared/application/ports/IdGenerator';
import type { DomainError } from '@/shared/domain/DomainError';
import { ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import type { RoutineInput } from '../dto';
import type { ExerciseRepository } from '../ports/ExerciseRepository';
import type { RoutineRepository } from '../ports/RoutineRepository';
import { buildRoutine } from './buildRoutine';

export class CreateRoutine {
  constructor(
    private readonly deps: {
      routines: RoutineRepository;
      exercises: ExerciseRepository;
      ids: IdGenerator;
    },
  ) {}

  async execute(userId: UserId, input: RoutineInput): Promise<Result<{ id: string }, DomainError>> {
    const routine = await buildRoutine(this.deps.exercises, userId, this.deps.ids.next(), input);
    if (!routine.ok) return routine;
    await this.deps.routines.save(routine.value);
    return ok({ id: routine.value.id });
  }
}
