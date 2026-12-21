import type { IdGenerator } from '@/shared/application/ports/IdGenerator';
import type { DomainError } from '@/shared/domain/DomainError';
import { ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import { FoodLogEntry } from '../../domain/FoodLogEntry';
import type { FoodLogEntryDto, MacrosDto } from '../dto';
import type { FoodLogRepository } from '../ports/FoodLogRepository';
import { toEntryDto } from './mappers';
import { parseDate, parseMeal } from './parseDate';

export interface QuickAddInput {
  date: string;
  meal: string;
  name?: string | null;
  macros: MacrosDto;
}

/** Entrada rápida: kcal y macros escritos a mano, sin alimento del catálogo. */
export class QuickAddEntry {
  constructor(private readonly deps: { log: FoodLogRepository; ids: IdGenerator }) {}

  async execute(
    userId: UserId,
    input: QuickAddInput,
  ): Promise<Result<FoodLogEntryDto, DomainError>> {
    const date = parseDate(input.date);
    if (!date.ok) return date;
    const meal = parseMeal(input.meal);
    if (!meal.ok) return meal;
    const entry = FoodLogEntry.quick({
      id: this.deps.ids.next(),
      userId,
      date: date.value,
      meal: meal.value,
      name: input.name,
      macros: input.macros,
    });
    if (!entry.ok) return entry;
    await this.deps.log.save(entry.value);
    return ok(toEntryDto(entry.value));
  }
}
