import type { IdGenerator } from '@/shared/application/ports/IdGenerator';
import { DomainError } from '@/shared/domain/DomainError';
import { err, ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import { Routine, ROUTINE_NAME_MAX, routineExercisesFromSets } from '../../domain/Routine';
import type { RoutineRepository } from '../ports/RoutineRepository';
import type { WorkoutRepository } from '../ports/WorkoutRepository';

/** «Guardar como rutina»: crea una plantilla con los ejercicios, series y repeticiones de un entreno. */
export class CreateRoutineFromWorkout {
  constructor(
    private readonly deps: {
      routines: RoutineRepository;
      workouts: WorkoutRepository;
      ids: IdGenerator;
    },
  ) {}

  async execute(userId: UserId, workoutId: string): Promise<Result<{ id: string }, DomainError>> {
    const workout = await this.deps.workouts.findById(userId, workoutId);
    if (!workout) return err(DomainError.notFound('Entreno no encontrado'));
    const name = (workout.name ?? `Rutina del ${workout.date.value}`).slice(0, ROUTINE_NAME_MAX);
    const routine = Routine.create({
      id: this.deps.ids.next(),
      userId,
      name,
      exercises: routineExercisesFromSets(workout.sets),
    });
    if (!routine.ok) return routine;
    await this.deps.routines.save(routine.value);
    return ok({ id: routine.value.id });
  }
}
