import type { DomainError } from '@/shared/domain/DomainError';
import { ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import { NutritionGoals } from '../../domain/NutritionGoals';
import type { GoalsDto } from '../dto';
import type { NutritionGoalsRepository } from '../ports/NutritionGoalsRepository';
import { toGoalsDto } from './mappers';

/** Guarda los objetivos diarios y la unidad de peso. */
export class SetGoals {
  constructor(private readonly deps: { goals: NutritionGoalsRepository }) {}

  async execute(userId: UserId, input: GoalsDto): Promise<Result<GoalsDto, DomainError>> {
    const goals = NutritionGoals.create(input);
    if (!goals.ok) return goals;
    await this.deps.goals.save(userId, goals.value);
    return ok(toGoalsDto(goals.value));
  }
}
