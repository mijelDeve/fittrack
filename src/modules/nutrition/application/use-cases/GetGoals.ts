import type { UserId } from '@/shared/domain/UserId';
import { NutritionGoals } from '../../domain/NutritionGoals';
import type { GoalsDto } from '../dto';
import type { NutritionGoalsRepository } from '../ports/NutritionGoalsRepository';
import { toGoalsDto } from './mappers';

export class GetGoals {
  constructor(private readonly deps: { goals: NutritionGoalsRepository }) {}

  async execute(userId: UserId): Promise<GoalsDto> {
    return toGoalsDto((await this.deps.goals.get(userId)) ?? NutritionGoals.defaults());
  }
}
