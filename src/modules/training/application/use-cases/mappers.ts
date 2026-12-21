import type { Exercise } from '../../domain/Exercise';
import type { Workout } from '../../domain/Workout';
import type { WorkoutDto, WorkoutExerciseDto } from '../dto';

export function toWorkoutDto(workout: Workout, exercises: Map<string, Exercise>): WorkoutDto {
  const groups: WorkoutExerciseDto[] = [];
  let current: WorkoutExerciseDto | undefined;
  for (const set of workout.sets) {
    // Agrupa series consecutivas del mismo ejercicio (un ejercicio repetido más tarde forma otro bloque)
    if (!current || current.exerciseId !== set.exerciseId) {
      const ex = exercises.get(set.exerciseId);
      current = {
        exerciseId: set.exerciseId,
        name: ex?.name ?? 'Ejercicio eliminado',
        muscleGroup: ex?.muscleGroup ?? 'other',
        sets: [],
      };
      groups.push(current);
    }
    current.sets.push({ reps: set.reps, weight: set.weight, rpe: set.rpe });
  }
  return {
    id: workout.id,
    date: workout.date.value,
    name: workout.name,
    notes: workout.notes,
    volume: workout.volume(),
    exercises: groups,
  };
}
