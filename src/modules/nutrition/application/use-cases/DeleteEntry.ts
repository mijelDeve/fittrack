import { DomainError } from '@/shared/domain/DomainError';
import { err, ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import type { FoodLogRepository } from '../ports/FoodLogRepository';

export class DeleteEntry {
  constructor(private readonly deps: { log: FoodLogRepository }) {}

  async execute(userId: UserId, id: string): Promise<Result<void, DomainError>> {
    return (await this.deps.log.delete(userId, id))
      ? ok(undefined)
      : err(DomainError.notFound('Entrada no encontrada'));
  }
}
