import { estimatedOneRepMax, type SetLike } from './calculations';

/** Récord personal de un ejercicio: máximo peso y máximo 1RM estimado. */
export interface PersonalRecord {
  maxWeight: number;
  maxE1rm: number;
}

export const NO_RECORD: PersonalRecord = { maxWeight: 0, maxE1rm: 0 };

export function computeRecord(sets: readonly SetLike[]): PersonalRecord {
  return sets.reduce<PersonalRecord>(
    (acc, s) => ({
      maxWeight: s.reps > 0 ? Math.max(acc.maxWeight, s.weight) : acc.maxWeight,
      maxE1rm: Math.max(acc.maxE1rm, estimatedOneRepMax(s) ?? 0),
    }),
    NO_RECORD,
  );
}

export interface RecordBreak {
  weight: boolean;
  e1rm: boolean;
}

/**
 * ¿La serie bate el récord previo? Solo cuenta si ya había historial
 * (la primera vez que se hace un ejercicio no es un "PR").
 */
export function breaksRecord(set: SetLike, previous: PersonalRecord | null): RecordBreak {
  if (!previous || (previous.maxWeight === 0 && previous.maxE1rm === 0) || set.reps <= 0) {
    return { weight: false, e1rm: false };
  }
  const e1rm = estimatedOneRepMax(set) ?? 0;
  return { weight: set.weight > previous.maxWeight, e1rm: e1rm > previous.maxE1rm };
}

/** Recorre series en orden cronológico y marca las que batieron el récord acumulado. */
export function markRecordBreaks<T extends SetLike>(
  sets: readonly T[],
  initial: PersonalRecord | null,
) {
  let current = initial;
  return sets.map((set) => {
    const result = breaksRecord(set, current);
    const next = computeRecord([set]);
    current = {
      maxWeight: Math.max(current?.maxWeight ?? 0, next.maxWeight),
      maxE1rm: Math.max(current?.maxE1rm ?? 0, next.maxE1rm),
    };
    return { set, ...result };
  });
}
