import { DateOnly } from '@/shared/domain/DateOnly';
import type { UserId } from '@/shared/domain/UserId';
import type { BodyWeightDto } from '../dto';
import type { BodyWeightRepository } from '../ports/BodyWeightRepository';

/** Últimos registros de peso, del más reciente al más antiguo. */
export class ListBodyWeight {
  constructor(private readonly deps: { weights: BodyWeightRepository }) {}

  async execute(
    userId: UserId,
    options: { limit?: number; from?: string } = {},
  ): Promise<BodyWeightDto[]> {
    const from = options.from ? DateOnly.parse(options.from) : undefined;
    const entries = await this.deps.weights.list(userId, {
      limit: Math.min(options.limit ?? 30, 1000),
      from: from?.ok ? from.value : undefined,
    });
    return entries.map((e) => ({ date: e.date.value, weight: e.weight }));
  }
}
