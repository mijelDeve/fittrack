import type { RepTargetDto, RoutineDto, RoutineInput } from '@/modules/training';
import { newKey } from './draft';

export interface RoutineExerciseDraft {
  key: string;
  exerciseId: string;
  sets: number;
  /** Texto libre: «8», «8-12», «8 a 12» o vacío. */
  reps: string;
}

export interface RoutineDraft {
  name: string;
  notes: string;
  exercises: RoutineExerciseDraft[];
}

export const DEFAULT_SETS = 3;

/** «8–12» o «8» para mostrar un objetivo de repeticiones. */
export function formatRepTarget(reps: RepTargetDto | null): string {
  if (!reps) return '';
  return reps.min === reps.max ? String(reps.min) : `${reps.min}–${reps.max}`;
}

export type RepParse = { ok: true; value: RepTargetDto | null } | { ok: false; error: string };

/** Interpreta lo escrito en el campo de repeticiones. */
export function parseRepTarget(raw: string): RepParse {
  const text = raw.trim();
  if (text === '') return { ok: true, value: null };
  const match = /^(\d{1,4})\s*(?:(?:-|–|—|a)\s*(\d{1,4}))?$/i.exec(text);
  if (!match) return { ok: false, error: 'escribe las repeticiones como «8» o «8-12»' };
  const min = Number(match[1]);
  const max = match[2] === undefined ? min : Number(match[2]);
  if (min < 1) return { ok: false, error: 'las repeticiones deben ser mayores que 0' };
  if (min > max) return { ok: false, error: 'el mínimo de repeticiones supera al máximo' };
  return { ok: true, value: { min, max } };
}

export function draftFromRoutine(r: RoutineDto): RoutineDraft {
  return {
    name: r.name,
    notes: r.notes ?? '',
    exercises: r.exercises.map((e) => ({
      key: newKey(),
      exerciseId: e.exerciseId,
      sets: e.sets,
      reps: formatRepTarget(e.reps),
    })),
  };
}

export const emptyRoutineDraft = (): RoutineDraft => ({ name: '', notes: '', exercises: [] });

export function routineSignature(d: RoutineDraft): string {
  return JSON.stringify([d.name, d.notes, d.exercises.map((e) => [e.exerciseId, e.sets, e.reps])]);
}

export type RoutinePayload = { ok: true; payload: RoutineInput } | { ok: false; error: string };

export function toRoutinePayload(draft: RoutineDraft, names: Map<string, string>): RoutinePayload {
  if (draft.name.trim() === '') return { ok: false, error: 'Ponle un nombre a la rutina' };
  if (draft.exercises.length === 0) return { ok: false, error: 'Añade al menos un ejercicio' };
  const exercises: RoutineInput['exercises'] = [];
  for (const e of draft.exercises) {
    const reps = parseRepTarget(e.reps);
    if (!reps.ok)
      return { ok: false, error: `${names.get(e.exerciseId) ?? 'Ejercicio'}: ${reps.error}` };
    exercises.push({ exerciseId: e.exerciseId, sets: e.sets, reps: reps.value });
  }
  return {
    ok: true,
    payload: { name: draft.name.trim(), notes: draft.notes.trim() || null, exercises },
  };
}
