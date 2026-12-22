import { DomainError } from '@/shared/domain/DomainError';
import { err, ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import type { RoutineRepository } from '../ports/RoutineRepository';

/** Elimina la plantilla. Los entrenos hechos a partir de ella no se tocan. */
export class DeleteRoutine {
  constructor(private readonly deps: { routines: RoutineRepository }) {}

  async execute(userId: UserId, id: string): Promise<Result<void, DomainError>> {
    return (await this.deps.routines.delete(userId, id))
      ? ok(undefined)
      : err(DomainError.notFound('Rutina no encontrada'));
  }
}
