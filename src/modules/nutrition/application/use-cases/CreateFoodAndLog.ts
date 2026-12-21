import type { IdGenerator } from '@/shared/application/ports/IdGenerator';
import type { DomainError } from '@/shared/domain/DomainError';
import { ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import { Food } from '../../domain/Food';
import { FoodLogEntry } from '../../domain/FoodLogEntry';
import type { FoodDto, FoodInput, FoodLogEntryDto } from '../dto';
import type { FoodLogRepository } from '../ports/FoodLogRepository';
import type { FoodRepository } from '../ports/FoodRepository';
import { toEntryDto, toFoodDto } from './mappers';
import { parseDate, parseMeal } from './parseDate';

/** Crea un alimento y lo registra en el diario en un solo paso. */
export class CreateFoodAndLog {
  constructor(
    private readonly deps: { foods: FoodRepository; log: FoodLogRepository; ids: IdGenerator },
  ) {}

  async execute(
    userId: UserId,
    input: { food: FoodInput; date: string; meal: string; grams: number },
  ): Promise<Result<{ food: FoodDto; entry: FoodLogEntryDto }, DomainError>> {
    const date = parseDate(input.date);
    if (!date.ok) return date;
    const meal = parseMeal(input.meal);
    if (!meal.ok) return meal;
    const food = Food.create({ id: this.deps.ids.next(), userId, ...input.food });
    if (!food.ok) return food;
    const entry = FoodLogEntry.fromFood({
      id: this.deps.ids.next(),
      date: date.value,
      meal: meal.value,
      food: food.value,
      grams: input.grams,
    });
    if (!entry.ok) return entry;
    await this.deps.foods.save(food.value);
    await this.deps.log.save(entry.value);
    return ok({ food: toFoodDto(food.value, 1), entry: toEntryDto(entry.value) });
  }
}
