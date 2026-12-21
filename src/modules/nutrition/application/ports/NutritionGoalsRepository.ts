import type { UserId } from '@/shared/domain/UserId';
import type { NutritionGoals } from '../../domain/NutritionGoals';

export interface NutritionGoalsRepository {
  get(userId: UserId): Promise<NutritionGoals | null>;
  save(userId: UserId, goals: NutritionGoals): Promise<void>;
}
