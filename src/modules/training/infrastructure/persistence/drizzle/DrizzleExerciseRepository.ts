import { and, eq, inArray } from 'drizzle-orm';
import type { UserId } from '@/shared/domain/UserId';
import type { Database } from '@/shared/infrastructure/database/client';
import { Exercise } from '../../../domain/Exercise';
import type { MuscleGroup } from '../../../domain/MuscleGroup';
import type { ExerciseRepository } from '../../../application/ports/ExerciseRepository';
import { exercises } from './schema';

type Row = typeof exercises.$inferSelect;
const toDomain = (r: Row) =>
  Exercise.restore({ id: r.id, userId: r.userId as UserId, name: r.name, muscleGroup: r.muscleGroup as MuscleGroup });
const toRow = (e: Exercise) => ({
  id: e.id,
  userId: e.userId,
  name: e.name,
  nameKey: e.nameKey,
  muscleGroup: e.muscleGroup,
});

export class DrizzleExerciseRepository implements ExerciseRepository {
  constructor(private readonly db: Database) {}

  async list(userId: UserId) {
    return (await this.db.select().from(exercises).where(eq(exercises.userId, userId))).map(toDomain);
  }

  async findById(userId: UserId, id: string) {
    const [row] = await this.db
      .select()
      .from(exercises)
      .where(and(eq(exercises.userId, userId), eq(exercises.id, id)));
    return row ? toDomain(row) : null;
  }

  async findByIds(userId: UserId, ids: readonly string[]) {
    if (ids.length === 0) return [];
    const rows = await this.db
      .select()
      .from(exercises)
      .where(and(eq(exercises.userId, userId), inArray(exercises.id, [...ids])));
    return rows.map(toDomain);
  }

  async findByNameKey(userId: UserId, nameKey: string) {
    const [row] = await this.db
      .select()
      .from(exercises)
      .where(and(eq(exercises.userId, userId), eq(exercises.nameKey, nameKey)));
    return row ? toDomain(row) : null;
  }

  async save(exercise: Exercise) {
    const row = toRow(exercise);
    await this.db
      .insert(exercises)
      .values(row)
      .onConflictDoUpdate({
        target: exercises.id,
        set: { name: row.name, nameKey: row.nameKey, muscleGroup: row.muscleGroup },
        setWhere: eq(exercises.userId, exercise.userId),
      });
  }

  async saveMany(list: readonly Exercise[]) {
    if (list.length === 0) return;
    await this.db.insert(exercises).values(list.map(toRow)).onConflictDoNothing();
  }

  async delete(userId: UserId, id: string) {
    const deleted = await this.db
      .delete(exercises)
      .where(and(eq(exercises.userId, userId), eq(exercises.id, id)))
      .returning({ id: exercises.id });
    return deleted.length > 0;
  }
}
