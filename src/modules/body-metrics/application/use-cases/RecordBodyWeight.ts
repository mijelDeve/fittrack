import { DateOnly } from '@/shared/domain/DateOnly';
import type { DomainError } from '@/shared/domain/DomainError';
import { ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import { BodyWeightEntry } from '../../domain/BodyWeightEntry';
import type { BodyWeightDto } from '../dto';
import type { BodyWeightRepository } from '../ports/BodyWeightRepository';

/** Registra el peso de un día; si ya había uno, lo sobrescribe. */
export class RecordBodyWeight {
  constructor(private readonly deps: { weights: BodyWeightRepository }) {}

  async execute(
    userId: UserId,
    input: { date: string; weight: number },
  ): Promise<Result<BodyWeightDto, DomainError>> {
    const date = DateOnly.parse(input.date);
    if (!date.ok) return date;
    const entry = BodyWeightEntry.record({ userId, date: date.value, weight: input.weight });
    if (!entry.ok) return entry;
    await this.deps.weights.upsert(entry.value);
    return ok({ date: entry.value.date.value, weight: entry.value.weight });
  }
}
