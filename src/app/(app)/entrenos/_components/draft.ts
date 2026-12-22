import type {
  ExerciseHistoryDto,
  RoutineDto,
  WorkoutDto,
  WorkoutInput,
  WorkoutSetDto,
} from '@/modules/training';
import { formatNumber, formatShortDate, parseDecimal } from '@/ui/format';

export interface SetDraft {
  weight: string;
  reps: string;
  rpe: string;
}

export interface ExerciseDraft {
  key: string;
  exerciseId: string;
  sets: SetDraft[];
  /** Objetivo de la rutina de la que sale el entreno, p. ej. «3 × 8–12». */
  target?: string;
  /** Repeticiones objetivo (mínimo del rango): valor por defecto si no hay historial. */
  targetReps?: number;
}

export interface WorkoutDraft {
  date: string;
  name: string;
  notes: string;
  exercises: ExerciseDraft[];
}

let keyCounter = 0;
export const newKey = () => `k${Date.now().toString(36)}${(keyCounter++).toString(36)}`;

export const emptySet = (): SetDraft => ({ weight: '', reps: '', rpe: '' });

const str = (n: number | null) => (n === null ? '' : String(n));

export function draftFromWorkout(w: WorkoutDto): WorkoutDraft {
  return {
    date: w.date,
    name: w.name ?? '',
    notes: w.notes ?? '',
    exercises: w.exercises.map((e) => ({
      key: newKey(),
      exerciseId: e.exerciseId,
      sets: e.sets.map((s) => ({ weight: str(s.weight), reps: str(s.reps), rpe: str(s.rpe) })),
    })),
  };
}

/** Entreno nuevo a partir de una rutina: sus ejercicios, con tantas series vacías como indica. */
export function draftFromRoutine(r: RoutineDto, date: string): WorkoutDraft {
  return {
    date,
    name: r.name,
    notes: '',
    exercises: r.exercises.map((e) => ({
      key: newKey(),
      exerciseId: e.exerciseId,
      sets: Array.from({ length: e.sets }, emptySet),
      target: e.reps
        ? `${e.sets} × ${e.reps.min === e.reps.max ? e.reps.min : `${e.reps.min}–${e.reps.max}`}`
        : `${e.sets} ${e.sets === 1 ? 'serie' : 'series'}`,
      targetReps: e.reps?.min,
    })),
  };
}

export function emptyDraft(date: string): WorkoutDraft {
  return { date, name: '', notes: '', exercises: [] };
}

/** Comparación estable (sin claves internas) para saber si hay cambios. */
export function draftSignature(d: WorkoutDraft): string {
  return JSON.stringify([d.date, d.name, d.notes, d.exercises.map((e) => [e.exerciseId, e.sets])]);
}

/** «3×8 @ 80 kg» o «2×8 @ 80, 1×6 @ 85 kg» */
export function summarizeSets(sets: readonly WorkoutSetDto[], unit: string): string {
  const groups: Array<{ count: number; reps: number; weight: number }> = [];
  for (const s of sets) {
    const last = groups.at(-1);
    if (last && last.reps === s.reps && last.weight === s.weight) last.count += 1;
    else groups.push({ count: 1, reps: s.reps, weight: s.weight });
  }
  return `${groups.map((g) => `${g.count}×${g.reps} @ ${formatNumber(g.weight, 2)}`).join(', ')} ${unit}`;
}

export function lastTimeHint(
  history: ExerciseHistoryDto | undefined,
  unit: string,
  currentYear: number,
): string | null {
  if (!history?.last) return null;
  return `Última vez: ${summarizeSets(history.last.sets, unit)} (${formatShortDate(history.last.date, currentYear)})`;
}

/** Serie anterior equivalente (misma posición), usada como placeholder y como valor por defecto. */
export function previousSet(
  history: ExerciseHistoryDto | undefined,
  index: number,
): WorkoutSetDto | undefined {
  return history?.last?.sets[index];
}

export interface EffectiveSet {
  reps: number | undefined;
  weight: number | undefined;
  rpe: number | null | undefined;
}

/**
 * Valor efectivo de una fila: lo escrito o, si está vacío, el de la última vez (y, para las
 * repeticiones, el objetivo de la rutina si no hay historial).
 */
export function effectiveSet(
  set: SetDraft,
  previous: WorkoutSetDto | undefined,
  targetReps?: number,
): EffectiveSet {
  const reps = parseDecimal(set.reps) ?? previous?.reps ?? targetReps;
  const weight = parseDecimal(set.weight) ?? previous?.weight;
  const rpeTyped = parseDecimal(set.rpe);
  return { reps, weight, rpe: rpeTyped === undefined ? null : rpeTyped };
}

export type PayloadResult = { ok: true; payload: WorkoutInput } | { ok: false; error: string };

export function toPayload(
  draft: WorkoutDraft,
  history: Record<string, ExerciseHistoryDto>,
  names: Map<string, string>,
): PayloadResult {
  if (draft.exercises.length === 0) return { ok: false, error: 'Añade al menos un ejercicio' };
  const exercises: WorkoutInput['exercises'] = [];
  for (const ex of draft.exercises) {
    const name = names.get(ex.exerciseId) ?? 'Ejercicio';
    if (ex.sets.length === 0) return { ok: false, error: `${name}: añade al menos una serie` };
    const sets: WorkoutInput['exercises'][number]['sets'] = [];
    for (const [i, s] of ex.sets.entries()) {
      const e = effectiveSet(s, previousSet(history[ex.exerciseId], i), ex.targetReps);
      if (e.reps === undefined || e.weight === undefined) {
        return { ok: false, error: `${name}, serie ${i + 1}: completa peso y repeticiones` };
      }
      if ([e.reps, e.weight, e.rpe ?? 0].some((n) => Number.isNaN(n))) {
        return { ok: false, error: `${name}, serie ${i + 1}: hay un número inválido` };
      }
      if (!Number.isInteger(e.reps))
        return { ok: false, error: `${name}, serie ${i + 1}: las repeticiones deben ser enteras` };
      sets.push({ reps: e.reps, weight: e.weight, rpe: e.rpe });
    }
    exercises.push({ exerciseId: ex.exerciseId, sets });
  }
  return {
    ok: true,
    payload: {
      date: draft.date,
      name: draft.name.trim() || null,
      notes: draft.notes.trim() || null,
      exercises,
    },
  };
}
