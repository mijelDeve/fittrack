import { DomainError } from '@/shared/domain/DomainError';
import { err, ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import type { FoodLogEntryDto, MacrosDto } from '../dto';
import type { FoodLogRepository } from '../ports/FoodLogRepository';
import { toEntryDto } from './mappers';

export type EditEntryInput = { grams: number } | { macros: MacrosDto };

/** Cambia los gramos de una entrada (o los valores de una entrada rápida). */
export class EditEntry {
  constructor(private readonly deps: { log: FoodLogRepository }) {}

  async execute(
    userId: UserId,
    id: string,
    input: EditEntryInput,
  ): Promise<Result<FoodLogEntryDto, DomainError>> {
    const entry = await this.deps.log.findById(userId, id);
    if (!entry) return err(DomainError.notFound('Entrada no encontrada'));
    const changed =
      'grams' in input ? entry.changeGrams(input.grams) : entry.changeMacros(input.macros);
    if (!changed.ok) return changed;
    await this.deps.log.save(entry);
    return ok(toEntryDto(entry));
  }
}
