import { DomainError } from '@/shared/domain/DomainError';
import { err, ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import type { FoodRepository } from '../ports/FoodRepository';

/** Borra un alimento del catálogo; las entradas del diario conservan su instantánea. */
export class DeleteFood {
  constructor(private readonly deps: { foods: FoodRepository }) {}

  async execute(userId: UserId, id: string): Promise<Result<void, DomainError>> {
    return (await this.deps.foods.delete(userId, id))
      ? ok(undefined)
      : err(DomainError.notFound('Alimento no encontrado'));
  }
}
