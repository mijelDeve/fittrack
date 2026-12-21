import { and, asc, count, eq, isNotNull } from 'drizzle-orm';
import { DateOnly } from '@/shared/domain/DateOnly';
import type { UserId } from '@/shared/domain/UserId';
import type { Database } from '@/shared/infrastructure/database/client';
import { FoodLogEntry } from '../../../domain/FoodLogEntry';
import type { Meal } from '../../../domain/Meal';
import type { FoodLogRepository } from '../../../application/ports/FoodLogRepository';
import { foodLogEntries } from './schema';

type Row = typeof foodLogEntries.$inferSelect;
const toDomain = (r: Row) =>
  FoodLogEntry.restore({
    id: r.id,
    userId: r.userId as UserId,
    date: DateOnly.unsafe(r.date),
    meal: r.meal as Meal,
    foodId: r.foodId,
    name: r.name,
    grams: r.grams,
    macros: { kcal: r.kcal, protein: r.protein, carbs: r.carbs, fat: r.fat },
  });
const toRow = (e: FoodLogEntry) => ({
  id: e.id,
  userId: e.userId,
  date: e.date.value,
  meal: e.meal,
  foodId: e.foodId,
  name: e.name,
  grams: e.grams,
  ...e.macros.toJSON(),
});

export class DrizzleFoodLogRepository implements FoodLogRepository {
  constructor(private readonly db: Database) {}

  async listByDate(userId: UserId, date: DateOnly) {
    const rows = await this.db
      .select()
      .from(foodLogEntries)
      .where(and(eq(foodLogEntries.userId, userId), eq(foodLogEntries.date, date.value)))
      .orderBy(asc(foodLogEntries.createdAt), asc(foodLogEntries.id));
    return rows.map(toDomain);
  }

  async findById(userId: UserId, id: string) {
    const [row] = await this.db
      .select()
      .from(foodLogEntries)
      .where(and(eq(foodLogEntries.userId, userId), eq(foodLogEntries.id, id)));
    return row ? toDomain(row) : null;
  }

  async save(entry: FoodLogEntry) {
    const row = toRow(entry);
    await this.db
      .insert(foodLogEntries)
      .values(row)
      .onConflictDoUpdate({
        target: foodLogEntries.id,
        set: { grams: row.grams, kcal: row.kcal, protein: row.protein, carbs: row.carbs, fat: row.fat, meal: row.meal },
        setWhere: eq(foodLogEntries.userId, entry.userId),
      });
  }

  async saveMany(entries: readonly FoodLogEntry[]) {
    if (entries.length > 0) await this.db.insert(foodLogEntries).values(entries.map(toRow));
  }

  async delete(userId: UserId, id: string) {
    const rows = await this.db
      .delete(foodLogEntries)
      .where(and(eq(foodLogEntries.userId, userId), eq(foodLogEntries.id, id)))
      .returning({ id: foodLogEntries.id });
    return rows.length > 0;
  }

  async foodUsage(userId: UserId) {
    const rows = await this.db
      .select({ foodId: foodLogEntries.foodId, uses: count() })
      .from(foodLogEntries)
      .where(and(eq(foodLogEntries.userId, userId), isNotNull(foodLogEntries.foodId)))
      .groupBy(foodLogEntries.foodId);
    return new Map(rows.map((r) => [r.foodId!, Number(r.uses)]));
  }
}
