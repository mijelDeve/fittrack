import type { FoodLogEntry } from './FoodLogEntry';
import { Macros } from './Macros';
import { MEALS, type Meal } from './Meal';

/** Totales del día y por comida. */
export function summarizeDay(entries: readonly FoodLogEntry[]) {
  const byMeal = Object.fromEntries(MEALS.map((m) => [m, Macros.ZERO])) as Record<Meal, Macros>;
  for (const e of entries) byMeal[e.meal] = byMeal[e.meal].add(e.macros);
  return { totals: Macros.sum(entries.map((e) => e.macros)), byMeal };
}
