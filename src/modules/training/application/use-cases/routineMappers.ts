import type { Exercise } from '../../domain/Exercise';
import type { Routine } from '../../domain/Routine';
import type { RoutineDto, RoutineSummaryDto } from '../dto';

export function toRoutineDto(routine: Routine, exercises: Map<string, Exercise>): RoutineDto {
  return {
    id: routine.id,
    name: routine.name,
    notes: routine.notes,
    exercises: routine.exercises.map((e) => {
      const ex = exercises.get(e.exerciseId);
      return {
        exerciseId: e.exerciseId,
        name: ex?.name ?? 'Ejercicio eliminado',
        muscleGroup: ex?.muscleGroup ?? 'other',
        sets: e.sets,
        reps: e.reps ? { min: e.reps.min, max: e.reps.max } : null,
      };
    }),
  };
}

export function toRoutineSummaryDto(
  routine: Routine,
  names: Map<string, string>,
): RoutineSummaryDto {
  return {
    id: routine.id,
    name: routine.name,
    exerciseNames: routine.exercises.map((e) => names.get(e.exerciseId) ?? 'Ejercicio eliminado'),
    setCount: routine.totalSets(),
  };
}
