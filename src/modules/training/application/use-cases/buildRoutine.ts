import { DomainError } from '@/shared/domain/DomainError';
import { err, ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import { Routine } from '../../domain/Routine';
import type { RoutineInput } from '../dto';
import type { ExerciseRepository } from '../ports/ExerciseRepository';

/** Valida la entrada y que todos los ejercicios pertenezcan al usuario. */
export async function buildRoutine(
  exercises: ExerciseRepository,
  userId: UserId,
  id: string,
  input: RoutineInput,
): Promise<Result<Routine, DomainError>> {
  const ids = [...new Set(input.exercises.map((e) => e.exerciseId))];
  const owned = await exercises.findByIds(userId, ids);
  if (owned.length !== ids.length)
    return err(DomainError.validation('Hay ejercicios que no existen', 'exercises'));
  const routine = Routine.create({
    id,
    userId,
    name: input.name,
    notes: input.notes,
    exercises: input.exercises,
  });
  return routine.ok ? ok(routine.value) : routine;
}
