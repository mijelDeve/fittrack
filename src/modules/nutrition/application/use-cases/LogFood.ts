import type { IdGenerator } from '@/shared/application/ports/IdGenerator';
import { DomainError } from '@/shared/domain/DomainError';
import { err, ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import { FoodLogEntry } from '../../domain/FoodLogEntry';
import type { FoodLogEntryDto } from '../dto';
import type { FoodLogRepository } from '../ports/FoodLogRepository';
import type { FoodRepository } from '../ports/FoodRepository';
import { toEntryDto } from './mappers';
import { parseDate, parseMeal } from './parseDate';

export interface LogFoodInput {
  date: string;
  meal: string;
  foodId: string;
  grams: number;
}

/** Registra un alimento del catálogo con una cantidad en gramos. */
export class LogFood {
  constructor(
    private readonly deps: { foods: FoodRepository; log: FoodLogRepository; ids: IdGenerator },
  ) {}

  async execute(
    userId: UserId,
    input: LogFoodInput,
  ): Promise<Result<FoodLogEntryDto, DomainError>> {
    const date = parseDate(input.date);
    if (!date.ok) return date;
    const meal = parseMeal(input.meal);
    if (!meal.ok) return meal;
    const food = await this.deps.foods.findById(userId, input.foodId);
    if (!food) return err(DomainError.notFound('Alimento no encontrado'));
    const entry = FoodLogEntry.fromFood({
      id: this.deps.ids.next(),
      date: date.value,
      meal: meal.value,
      food,
      grams: input.grams,
    });
    if (!entry.ok) return entry;
    await this.deps.log.save(entry.value);
    return ok(toEntryDto(entry.value));
  }
}
