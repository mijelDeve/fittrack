import { and, eq } from 'drizzle-orm';
import type { UserId } from '@/shared/domain/UserId';
import type { Database } from '@/shared/infrastructure/database/client';
import { Food } from '../../../domain/Food';
import type { FoodRepository } from '../../../application/ports/FoodRepository';
import { foods } from './schema';

type Row = typeof foods.$inferSelect;
const toDomain = (r: Row) =>
  Food.restore({
    id: r.id,
    userId: r.userId as UserId,
    name: r.name,
    servingGrams: r.servingGrams,
    per100g: { kcal: r.kcal, protein: r.protein, carbs: r.carbs, fat: r.fat },
  });
const toRow = (f: Food) => ({ id: f.id, userId: f.userId, name: f.name, servingGrams: f.servingGrams, ...f.per100g.toJSON() });

export class DrizzleFoodRepository implements FoodRepository {
  constructor(private readonly db: Database) {}

  async list(userId: UserId) {
    return (await this.db.select().from(foods).where(eq(foods.userId, userId))).map(toDomain);
  }

  async findById(userId: UserId, id: string) {
    const [row] = await this.db
      .select()
      .from(foods)
      .where(and(eq(foods.userId, userId), eq(foods.id, id)));
    return row ? toDomain(row) : null;
  }

  async save(food: Food) {
    const { id: _id, userId: _u, ...set } = toRow(food);
    await this.db
      .insert(foods)
      .values(toRow(food))
      .onConflictDoUpdate({ target: foods.id, set, setWhere: eq(foods.userId, food.userId) });
  }

  async saveMany(list: readonly Food[]) {
    if (list.length > 0) await this.db.insert(foods).values(list.map(toRow)).onConflictDoNothing();
  }

  async delete(userId: UserId, id: string) {
    const rows = await this.db
      .delete(foods)
      .where(and(eq(foods.userId, userId), eq(foods.id, id)))
      .returning({ id: foods.id });
    return rows.length > 0;
  }
}
