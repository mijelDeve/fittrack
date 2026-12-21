import type { UserId } from '@/shared/domain/UserId';
import type { DomainError } from '@/shared/domain/DomainError';
import { ok, type Result } from '@/shared/domain/Result';
import { summarizeDay } from '../../domain/DailyIntake';
import { MEALS, type Meal } from '../../domain/Meal';
import { NutritionGoals } from '../../domain/NutritionGoals';
import type { DayDto, FoodLogEntryDto, MacrosDto } from '../dto';
import type { FoodLogRepository } from '../ports/FoodLogRepository';
import type { NutritionGoalsRepository } from '../ports/NutritionGoalsRepository';
import { toEntryDto, toGoalsDto } from './mappers';
import { parseDate } from './parseDate';

/** Diario de un día: entradas por comida, subtotales, totales y objetivos. */
export class GetDay {
  constructor(private readonly deps: { log: FoodLogRepository; goals: NutritionGoalsRepository }) {}

  async execute(userId: UserId, dateIso: string): Promise<Result<DayDto, DomainError>> {
    const date = parseDate(dateIso);
    if (!date.ok) return date;
    const [entries, goals] = await Promise.all([
      this.deps.log.listByDate(userId, date.value),
      this.deps.goals.get(userId),
    ]);
    const { totals, byMeal } = summarizeDay(entries);
    const grouped = Object.fromEntries(MEALS.map((m) => [m, [] as FoodLogEntryDto[]])) as Record<
      Meal,
      FoodLogEntryDto[]
    >;
    for (const e of entries) grouped[e.meal].push(toEntryDto(e));
    return ok({
      date: date.value.value,
      entries: grouped,
      mealTotals: Object.fromEntries(MEALS.map((m) => [m, byMeal[m].toJSON()])) as Record<
        Meal,
        MacrosDto
      >,
      totals: totals.toJSON(),
      goals: toGoalsDto(goals ?? NutritionGoals.defaults()),
    });
  }
}
