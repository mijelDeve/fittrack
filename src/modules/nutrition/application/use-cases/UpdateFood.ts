import { DomainError } from '@/shared/domain/DomainError';
import { err, ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import { Food } from '../../domain/Food';
import type { FoodDto, FoodInput } from '../dto';
import type { FoodRepository } from '../ports/FoodRepository';
import { toFoodDto } from './mappers';

/** Edita un alimento. No altera las entradas ya registradas (son instantáneas). */
export class UpdateFood {
  constructor(private readonly deps: { foods: FoodRepository }) {}

  async execute(
    userId: UserId,
    id: string,
    input: FoodInput,
  ): Promise<Result<FoodDto, DomainError>> {
    if (!(await this.deps.foods.findById(userId, id)))
      return err(DomainError.notFound('Alimento no encontrado'));
    const food = Food.create({ id, userId, ...input });
    if (!food.ok) return food;
    await this.deps.foods.save(food.value);
    return ok(toFoodDto(food.value));
  }
}
