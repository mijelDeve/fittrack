import { DateOnly } from '@/shared/domain/DateOnly';
import { DomainError } from '@/shared/domain/DomainError';
import { err, ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import type { BodyWeightRepository } from '../ports/BodyWeightRepository';

export class DeleteBodyWeight {
  constructor(private readonly deps: { weights: BodyWeightRepository }) {}

  async execute(userId: UserId, dateIso: string): Promise<Result<void, DomainError>> {
    const date = DateOnly.parse(dateIso);
    if (!date.ok) return date;
    return (await this.deps.weights.delete(userId, date.value))
      ? ok(undefined)
      : err(DomainError.notFound('No hay peso ese día'));
  }
}
