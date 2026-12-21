import { round } from '@/shared/domain/numbers';

export interface SetLike {
  reps: number;
  weight: number;
}

export function setVolume(set: SetLike): number {
  return set.reps * set.weight;
}

/** Volumen = Σ reps × peso. */
export function totalVolume(sets: readonly SetLike[]): number {
  return round(
    sets.reduce((acc, s) => acc + setVolume(s), 0),
    2,
  );
}

/** 1RM estimado con la fórmula de Epley: peso × (1 + reps / 30). Solo si reps > 0. */
export function estimatedOneRepMax(set: SetLike): number | null {
  if (set.reps <= 0) return null;
  return round(set.weight * (1 + set.reps / 30), 2);
}
