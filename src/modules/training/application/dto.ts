import type { MuscleGroup } from '../domain/MuscleGroup';

export { MUSCLE_GROUPS, type MuscleGroup } from '../domain/MuscleGroup';
export {
  ROUTINE_MAX_EXERCISES,
  ROUTINE_MAX_SETS,
  ROUTINE_NAME_MAX,
  ROUTINE_NOTES_MAX,
} from '../domain/Routine';

export const MUSCLE_GROUP_LABELS: Record<MuscleGroup, string> = {
  chest: 'Pecho',
  back: 'Espalda',
  shoulders: 'Hombros',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  legs: 'Piernas',
  glutes: 'Glúteos',
  calves: 'Gemelos',
  core: 'Core',
  full_body: 'Cuerpo completo',
  other: 'Otros',
};

export interface ExerciseDto {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  /** Fecha (AAAA-MM-DD) del último entreno con este ejercicio. */
  lastUsed: string | null;
  /** Nº de series registradas (para avisar antes de eliminar). */
  setCount: number;
}

export interface WorkoutSetDto {
  reps: number;
  weight: number;
  rpe: number | null;
}

export interface WorkoutExerciseDto {
  exerciseId: string;
  name: string;
  muscleGroup: MuscleGroup;
  sets: WorkoutSetDto[];
}

export interface WorkoutDto {
  id: string;
  date: string;
  name: string | null;
  notes: string | null;
  volume: number;
  exercises: WorkoutExerciseDto[];
}

export interface WorkoutSummaryDto {
  id: string;
  date: string;
  name: string | null;
  exerciseNames: string[];
  setCount: number;
  volume: number;
}

export interface WorkoutPageDto {
  items: WorkoutSummaryDto[];
  hasMore: boolean;
}

export interface LastPerformanceDto {
  date: string;
  sets: WorkoutSetDto[];
}

export interface ExerciseHistoryDto {
  last: LastPerformanceDto | null;
  record: { maxWeight: number; maxE1rm: number } | null;
}

/** Entrada para crear/editar: ejercicios en orden, cada uno con sus series. */
export interface WorkoutInput {
  date: string;
  name?: string | null;
  notes?: string | null;
  exercises: Array<{
    exerciseId: string;
    sets: Array<{ reps: number; weight: number; rpe?: number | null }>;
  }>;
}

export interface RepTargetDto {
  min: number;
  max: number;
}

export interface RoutineExerciseDto {
  exerciseId: string;
  name: string;
  muscleGroup: MuscleGroup;
  sets: number;
  reps: RepTargetDto | null;
}

export interface RoutineDto {
  id: string;
  name: string;
  notes: string | null;
  exercises: RoutineExerciseDto[];
}

export interface RoutineSummaryDto {
  id: string;
  name: string;
  exerciseNames: string[];
  setCount: number;
}

/** Entrada para crear/editar una rutina: ejercicios en orden con series y repeticiones objetivo. */
export interface RoutineInput {
  name: string;
  notes?: string | null;
  exercises: Array<{
    exerciseId: string;
    sets: number;
    reps?: RepTargetDto | null;
  }>;
}
