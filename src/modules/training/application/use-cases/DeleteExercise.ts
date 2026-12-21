import { DomainError } from '@/shared/domain/DomainError';
import { err, ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import type { ExerciseRepository } from '../ports/ExerciseRepository';

/** Elimina el ejercicio y sus series del historial (la UI avisa antes si tiene historial). */
export class DeleteExercise {
  constructor(private readonly deps: { exercises: ExerciseRepository }) {}

  async execute(userId: UserId, id: string): Promise<Result<void, DomainError>> {
    return (await this.deps.exercises.delete(userId, id))
      ? ok(undefined)
      : err(DomainError.notFound('Ejercicio no encontrado'));
  }
}
