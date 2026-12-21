import type { DateOnly } from '@/shared/domain/DateOnly';

/**
 * Días seguidos con actividad (entreno o comida registrada) hasta hoy.
 * Si hoy todavía no hay nada, la racha sigue viva contando desde ayer.
 */
export function computeStreak(activeDates: ReadonlySet<string>, today: DateOnly): number {
  let day = activeDates.has(today.value) ? today : today.addDays(-1);
  let streak = 0;
  while (activeDates.has(day.value)) {
    streak += 1;
    day = day.addDays(-1);
  }
  return streak;
}
