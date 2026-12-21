import type { Exercise } from '../../domain/Exercise';
import type { ExerciseDto } from '../dto';
import type { ExerciseUsage } from '../ports/WorkoutRepository';

export function toExerciseDto(e: Exercise, usage?: ExerciseUsage): ExerciseDto {
  return {
    id: e.id,
    name: e.name,
    muscleGroup: e.muscleGroup,
    lastUsed: usage?.lastUsed.value ?? null,
    setCount: usage?.setCount ?? 0,
  };
}
