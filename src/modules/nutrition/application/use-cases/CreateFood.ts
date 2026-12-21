import type { IdGenerator } from '@/shared/application/ports/IdGenerator';
import type { DomainError } from '@/shared/domain/DomainError';
import { ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import { Food } from '../../domain/Food';
import type { FoodDto, FoodInput } from '../dto';
import type { FoodRepository } from '../ports/FoodRepository';
import { toFoodDto } from './mappers';

export class CreateFood {
  constructor(private readonly deps: { foods: FoodRepository; ids: IdGenerator }) {}

  async execute(userId: UserId, input: FoodInput): Promise<Result<FoodDto, DomainError>> {
    const food = Food.create({ id: this.deps.ids.next(), userId, ...input });
    if (!food.ok) return food;
    await this.deps.foods.save(food.value);
    return ok(toFoodDto(food.value));
  }
}
