import { eq } from 'drizzle-orm';
import type { UserId } from '@/shared/domain/UserId';
import type { Database } from '@/shared/infrastructure/database/client';
import { NutritionGoals, type WeightUnit } from '../../../domain/NutritionGoals';
import type { NutritionGoalsRepository } from '../../../application/ports/NutritionGoalsRepository';
import { nutritionGoals } from './schema';

export class DrizzleNutritionGoalsRepository implements NutritionGoalsRepository {
  constructor(private readonly db: Database) {}

  async get(userId: UserId) {
    const [row] = await this.db.select().from(nutritionGoals).where(eq(nutritionGoals.userId, userId));
    return row
      ? NutritionGoals.restore({
          kcal: row.kcal,
          protein: row.protein,
          carbs: row.carbs,
          fat: row.fat,
          weightUnit: row.weightUnit as WeightUnit,
        })
      : null;
  }

  async save(userId: UserId, goals: NutritionGoals) {
    const values = { ...goals.props, updatedAt: new Date() };
    await this.db
      .insert(nutritionGoals)
      .values({ userId, ...values })
      .onConflictDoUpdate({ target: nutritionGoals.userId, set: values });
  }
}
