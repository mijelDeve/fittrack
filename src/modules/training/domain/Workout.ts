import type { DateOnly } from '@/shared/domain/DateOnly';
import { DomainError } from '@/shared/domain/DomainError';
import { Entity } from '@/shared/domain/Entity';
import { err, ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import { totalVolume } from './calculations';
import { createReps, createRpe, createWeight } from './measures';

export const WORKOUT_NAME_MAX = 80;
export const WORKOUT_NOTES_MAX = 2000;
export const WORKOUT_MAX_SETS = 300;

export interface WorkoutSet {
  readonly exerciseId: string;
  readonly position: number;
  readonly reps: number;
  readonly weight: number;
  readonly rpe: number | null;
}

export interface WorkoutSetInput {
  exerciseId: string;
  reps: number;
  weight: number;
  rpe?: number | null;
}

export interface WorkoutProps {
  id: string;
  userId: UserId;
  date: DateOnly;
  name?: string | null;
  notes?: string | null;
  sets: readonly WorkoutSetInput[];
}

function optionalText(
  value: string | null | undefined,
  max: number,
  field: string,
): Result<string | null, DomainError> {
  const v = value?.trim() ?? '';
  if (v.length === 0) return ok(null);
  if (v.length > max) return err(DomainError.validation(`Máximo ${max} caracteres`, field));
  return ok(v);
}

function buildSets(inputs: readonly WorkoutSetInput[]): Result<WorkoutSet[], DomainError> {
  if (inputs.length === 0) return err(DomainError.validation('Añade al menos una serie', 'sets'));
  if (inputs.length > WORKOUT_MAX_SETS)
    return err(DomainError.validation('Demasiadas series', 'sets'));
  const sets: WorkoutSet[] = [];
  for (const [i, input] of inputs.entries()) {
    const reps = createReps(input.reps);
    if (!reps.ok)
      return err(DomainError.validation(`Serie ${i + 1}: ${reps.error.message}`, 'reps'));
    const weight = createWeight(input.weight);
    if (!weight.ok)
      return err(DomainError.validation(`Serie ${i + 1}: ${weight.error.message}`, 'weight'));
    const rpe = createRpe(input.rpe);
    if (!rpe.ok) return err(DomainError.validation(`Serie ${i + 1}: ${rpe.error.message}`, 'rpe'));
    sets.push({
      exerciseId: input.exerciseId,
      position: i,
      reps: reps.value,
      weight: weight.value,
      rpe: rpe.value,
    });
  }
  return ok(sets);
}

/** Agregado raíz: un entreno con sus series en orden. */
export class Workout extends Entity {
  private constructor(
    id: string,
    readonly userId: UserId,
    readonly date: DateOnly,
    readonly name: string | null,
    readonly notes: string | null,
    readonly sets: readonly WorkoutSet[],
  ) {
    super(id);
  }

  static create(props: WorkoutProps): Result<Workout, DomainError> {
    const name = optionalText(props.name, WORKOUT_NAME_MAX, 'name');
    if (!name.ok) return name;
    const notes = optionalText(props.notes, WORKOUT_NOTES_MAX, 'notes');
    if (!notes.ok) return notes;
    const sets = buildSets(props.sets);
    if (!sets.ok) return sets;
    return ok(new Workout(props.id, props.userId, props.date, name.value, notes.value, sets.value));
  }

  static restore(props: {
    id: string;
    userId: UserId;
    date: DateOnly;
    name: string | null;
    notes: string | null;
    sets: WorkoutSet[];
  }) {
    const sets = [...props.sets].sort((a, b) => a.position - b.position);
    return new Workout(props.id, props.userId, props.date, props.name, props.notes, sets);
  }

  /** Copia con otra fecha e id (para «Repetir entreno»). */
  repeat(id: string, date: DateOnly): Workout {
    return new Workout(id, this.userId, date, this.name, null, this.sets);
  }

  volume(): number {
    return totalVolume(this.sets);
  }

  /** Ejercicios en orden de primera aparición. */
  exerciseIds(): string[] {
    return [...new Set(this.sets.map((s) => s.exerciseId))];
  }
}
