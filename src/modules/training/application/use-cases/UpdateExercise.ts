import { DomainError } from '@/shared/domain/DomainError';
import { err, ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import { exerciseNameKey } from '../../domain/Exercise';
import type { ExerciseRepository } from '../ports/ExerciseRepository';

/** Renombra un ejercicio y/o cambia su grupo muscular. */
export class UpdateExercise {
  constructor(private readonly deps: { exercises: ExerciseRepository }) {}

  async execute(
    userId: UserId,
    id: string,
    input: { name?: string; muscleGroup?: string },
  ): Promise<Result<void, DomainError>> {
    const exercise = await this.deps.exercises.findById(userId, id);
    if (!exercise) return err(DomainError.notFound('Ejercicio no encontrado'));
    if (input.name !== undefined) {
      // Comprobar el duplicado antes de modificar la entidad
      const clash = await this.deps.exercises.findByNameKey(userId, exerciseNameKey(input.name));
      if (clash && clash.id !== id)
        return err(DomainError.conflict('Ya tienes un ejercicio con ese nombre', 'name'));
      const renamed = exercise.rename(input.name);
      if (!renamed.ok) return renamed;
    }
    if (input.muscleGroup !== undefined) {
      const changed = exercise.changeMuscleGroup(input.muscleGroup);
      if (!changed.ok) return changed;
    }
    await this.deps.exercises.save(exercise);
    return ok(undefined);
  }
}
