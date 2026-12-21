import type { IdGenerator } from '@/shared/application/ports/IdGenerator';
import type { UserId } from '@/shared/domain/UserId';
import { Food } from '../../domain/Food';
import type { FoodRepository } from '../ports/FoodRepository';
import { DEFAULT_FOODS } from './defaultFoods';

/** Carga el catálogo inicial de alimentos de un usuario nuevo. */
export class SeedDefaultFoods {
  constructor(private readonly deps: { foods: FoodRepository; ids: IdGenerator }) {}

  async execute(userId: UserId): Promise<void> {
    await this.deps.foods.saveMany(
      DEFAULT_FOODS.map(({ name, servingGrams, per100g }) =>
        Food.restore({ id: this.deps.ids.next(), userId, name, servingGrams, per100g }),
      ),
    );
  }
}
