import { DateOnly } from '@/shared/domain/DateOnly';
import { DomainError } from '@/shared/domain/DomainError';
import { err, ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import { Workout } from '../../domain/Workout';
import type { WorkoutInput } from '../dto';
import type { ExerciseRepository } from '../ports/ExerciseRepository';

/** Valida la entrada y que todos los ejercicios pertenezcan al usuario. */
export async function buildWorkout(
  exercises: ExerciseRepository,
  userId: UserId,
  id: string,
  input: WorkoutInput,
): Promise<Result<Workout, DomainError>> {
  const date = DateOnly.parse(input.date);
  if (!date.ok) return date;
  const ids = [...new Set(input.exercises.map((e) => e.exerciseId))];
  const owned = await exercises.findByIds(userId, ids);
  if (owned.length !== ids.length)
    return err(DomainError.validation('Hay ejercicios que no existen', 'exercises'));
  const workout = Workout.create({
    id,
    userId,
    date: date.value,
    name: input.name,
    notes: input.notes,
    sets: input.exercises.flatMap((e) => e.sets.map((s) => ({ ...s, exerciseId: e.exerciseId }))),
  });
  return workout.ok ? ok(workout.value) : workout;
}
