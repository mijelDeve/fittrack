import { DomainError } from '@/shared/domain/DomainError';
import { Entity } from '@/shared/domain/Entity';
import { err, ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import { MAX_REPS } from './measures';

export const ROUTINE_NAME_MAX = 60;
export const ROUTINE_NOTES_MAX = 2000;
export const ROUTINE_MAX_EXERCISES = 30;
export const ROUTINE_MAX_SETS = 20;

/** Repeticiones objetivo: exactas (min = max) o un rango. */
export interface RepTarget {
  readonly min: number;
  readonly max: number;
}

export interface RoutineExercise {
  readonly exerciseId: string;
  readonly position: number;
  readonly sets: number;
  readonly reps: RepTarget | null;
}

export interface RoutineExerciseInput {
  exerciseId: string;
  sets: number;
  reps?: { min: number; max: number } | null;
}

export interface RoutineProps {
  id: string;
  userId: UserId;
  name: string;
  notes?: string | null;
  exercises: readonly RoutineExerciseInput[];
}

function validateName(raw: string): Result<string, DomainError> {
  const name = raw.trim().replace(/\s+/g, ' ');
  if (name.length === 0) return err(DomainError.validation('El nombre es obligatorio', 'name'));
  if (name.length > ROUTINE_NAME_MAX)
    return err(DomainError.validation(`Máximo ${ROUTINE_NAME_MAX} caracteres`, 'name'));
  return ok(name);
}

function validateNotes(raw: string | null | undefined): Result<string | null, DomainError> {
  const notes = raw?.trim() ?? '';
  if (notes.length === 0) return ok(null);
  if (notes.length > ROUTINE_NOTES_MAX)
    return err(DomainError.validation(`Máximo ${ROUTINE_NOTES_MAX} caracteres`, 'notes'));
  return ok(notes);
}

/** Rango de repeticiones válido: enteros entre 1 y el máximo, con min ≤ max. */
export function createRepTarget(
  value: { min: number; max: number } | null | undefined,
): Result<RepTarget | null, DomainError> {
  if (value === null || value === undefined) return ok(null);
  const { min, max } = value;
  const valid = (n: number) => Number.isInteger(n) && n >= 1 && n <= MAX_REPS;
  if (!valid(min) || !valid(max))
    return err(DomainError.validation('Las repeticiones deben ser enteros mayores que 0', 'reps'));
  if (min > max)
    return err(DomainError.validation('El mínimo de repeticiones supera al máximo', 'reps'));
  return ok({ min, max });
}

function buildExercises(
  inputs: readonly RoutineExerciseInput[],
): Result<RoutineExercise[], DomainError> {
  if (inputs.length === 0)
    return err(DomainError.validation('Añade al menos un ejercicio', 'exercises'));
  if (inputs.length > ROUTINE_MAX_EXERCISES)
    return err(DomainError.validation('Demasiados ejercicios', 'exercises'));
  const result: RoutineExercise[] = [];
  for (const [i, input] of inputs.entries()) {
    if (!Number.isInteger(input.sets) || input.sets < 1 || input.sets > ROUTINE_MAX_SETS) {
      return err(
        DomainError.validation(`Ejercicio ${i + 1}: entre 1 y ${ROUTINE_MAX_SETS} series`, 'sets'),
      );
    }
    const reps = createRepTarget(input.reps);
    if (!reps.ok)
      return err(DomainError.validation(`Ejercicio ${i + 1}: ${reps.error.message}`, 'reps'));
    result.push({ exerciseId: input.exerciseId, position: i, sets: input.sets, reps: reps.value });
  }
  return ok(result);
}

/** Agregado raíz: plantilla de entreno con ejercicios en orden, series y repeticiones objetivo. */
export class Routine extends Entity {
  private constructor(
    id: string,
    readonly userId: UserId,
    readonly name: string,
    readonly notes: string | null,
    readonly exercises: readonly RoutineExercise[],
  ) {
    super(id);
  }

  static create(props: RoutineProps): Result<Routine, DomainError> {
    const name = validateName(props.name);
    if (!name.ok) return name;
    const notes = validateNotes(props.notes);
    if (!notes.ok) return notes;
    const exercises = buildExercises(props.exercises);
    if (!exercises.ok) return exercises;
    return ok(new Routine(props.id, props.userId, name.value, notes.value, exercises.value));
  }

  /** Reconstruye desde persistencia (puede quedar vacía si se borraron sus ejercicios). */
  static restore(props: {
    id: string;
    userId: UserId;
    name: string;
    notes: string | null;
    exercises: RoutineExercise[];
  }) {
    const exercises = [...props.exercises].sort((a, b) => a.position - b.position);
    return new Routine(props.id, props.userId, props.name, props.notes, exercises);
  }

  totalSets(): number {
    return this.exercises.reduce((sum, e) => sum + e.sets, 0);
  }

  exerciseIds(): string[] {
    return [...new Set(this.exercises.map((e) => e.exerciseId))];
  }
}

/**
 * Plantilla a partir de las series de un entreno: agrupa series consecutivas del mismo
 * ejercicio, cuenta cuántas hay y toma como objetivo el rango de repeticiones hecho.
 */
export function routineExercisesFromSets(
  sets: readonly { exerciseId: string; reps: number }[],
): RoutineExerciseInput[] {
  const result: RoutineExerciseInput[] = [];
  let current: { exerciseId: string; reps: number[] } | undefined;
  const flush = () => {
    if (!current) return;
    const positive = current.reps.filter((r) => r > 0);
    result.push({
      exerciseId: current.exerciseId,
      sets: Math.min(current.reps.length, ROUTINE_MAX_SETS),
      reps:
        positive.length > 0
          ? {
              min: Math.min(...positive, MAX_REPS),
              max: Math.min(Math.max(...positive), MAX_REPS),
            }
          : null,
    });
  };
  for (const set of sets) {
    if (!current || current.exerciseId !== set.exerciseId) {
      flush();
      current = { exerciseId: set.exerciseId, reps: [] };
    }
    current.reps.push(set.reps);
  }
  flush();
  return result.slice(0, ROUTINE_MAX_EXERCISES);
}
