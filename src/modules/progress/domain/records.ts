export interface SessionLike {
  maxWeight: number;
  e1rm: number;
}

/**
 * Marca las sesiones (en orden cronológico) que batieron el récord acumulado de
 * peso máximo o de 1RM estimado. La primera sesión no cuenta como PR.
 */
export function markSessionRecords<T extends SessionLike>(
  sessions: readonly T[],
): Array<T & { pr: boolean }> {
  let bestWeight = 0;
  let bestE1rm = 0;
  return sessions.map((s, i) => {
    const pr = i > 0 && (s.maxWeight > bestWeight || s.e1rm > bestE1rm);
    bestWeight = Math.max(bestWeight, s.maxWeight);
    bestE1rm = Math.max(bestE1rm, s.e1rm);
    return { ...s, pr };
  });
}
