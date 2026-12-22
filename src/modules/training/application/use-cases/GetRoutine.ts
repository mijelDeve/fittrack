import { DomainError } from '@/shared/domain/DomainError';
import { err, ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import type { RoutineDto } from '../dto';
import type { ExerciseRepository } from '../ports/ExerciseRepository';
import type { RoutineRepository } from '../ports/RoutineRepository';
import { toRoutineDto } from './routineMappers';

export class GetRoutine {
  constructor(
    private readonly deps: { routines: RoutineRepository; exercises: ExerciseRepository },
  ) {}

  async execute(userId: UserId, id: string): Promise<Result<RoutineDto, DomainError>> {
    const routine = await this.deps.routines.findById(userId, id);
    if (!routine) return err(DomainError.notFound('Rutina no encontrada'));
    const exercises = await this.deps.exercises.findByIds(userId, routine.exerciseIds());
    return ok(toRoutineDto(routine, new Map(exercises.map((e) => [e.id, e]))));
  }
}
