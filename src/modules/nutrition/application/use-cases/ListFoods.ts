import type { UserId } from '@/shared/domain/UserId';
import type { FoodDto } from '../dto';
import type { FoodLogRepository } from '../ports/FoodLogRepository';
import type { FoodRepository } from '../ports/FoodRepository';
import { toFoodDto } from './mappers';

/** Catálogo de alimentos, los más usados primero. */
export class ListFoods {
  constructor(private readonly deps: { foods: FoodRepository; log: FoodLogRepository }) {}

  async execute(userId: UserId): Promise<FoodDto[]> {
    const [foods, usage] = await Promise.all([
      this.deps.foods.list(userId),
      this.deps.log.foodUsage(userId),
    ]);
    return foods
      .map((f) => toFoodDto(f, usage.get(f.id) ?? 0))
      .sort((a, b) => b.uses - a.uses || a.name.localeCompare(b.name, 'es'));
  }
}
