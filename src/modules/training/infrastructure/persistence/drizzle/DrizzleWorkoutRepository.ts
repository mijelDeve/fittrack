import { and, asc, count, desc, eq, inArray, max, ne, sql, type SQL } from 'drizzle-orm';
import { DateOnly } from '@/shared/domain/DateOnly';
import { round } from '@/shared/domain/numbers';
import type { UserId } from '@/shared/domain/UserId';
import type { Database } from '@/shared/infrastructure/database/client';
import type { PersonalRecord } from '../../../domain/PersonalRecords';
import { Workout, type WorkoutSet } from '../../../domain/Workout';
import type {
  ExerciseUsage,
  LastPerformance,
  WorkoutRepository,
  WorkoutSummary,
} from '../../../application/ports/WorkoutRepository';
import { workoutSets, workouts } from './schema';

type SetRow = typeof workoutSets.$inferSelect;
const toSet = (r: Pick<SetRow, 'exerciseId' | 'position' | 'reps' | 'weight' | 'rpe'>): WorkoutSet => ({
  exerciseId: r.exerciseId,
  position: r.position,
  reps: r.reps,
  weight: r.weight,
  rpe: r.rpe,
});

export class DrizzleWorkoutRepository implements WorkoutRepository {
  constructor(private readonly db: Database) {}

  async save(workout: Workout): Promise<void> {
    await this.db.transaction(async (tx) => {
      const values = {
        id: workout.id,
        userId: workout.userId,
        date: workout.date.value,
        name: workout.name,
        notes: workout.notes,
      };
      const saved = await tx
        .insert(workouts)
        .values(values)
        .onConflictDoUpdate({
          target: workouts.id,
          set: { date: values.date, name: values.name, notes: values.notes, updatedAt: new Date() },
          setWhere: eq(workouts.userId, workout.userId),
        })
        .returning({ id: workouts.id });
      if (saved.length === 0) throw new Error('El entreno pertenece a otro usuario');
      await tx.delete(workoutSets).where(eq(workoutSets.workoutId, workout.id));
      if (workout.sets.length > 0) {
        await tx.insert(workoutSets).values(
          workout.sets.map((s) => ({
            workoutId: workout.id,
            userId: workout.userId,
            exerciseId: s.exerciseId,
            position: s.position,
            reps: s.reps,
            weight: s.weight,
            rpe: s.rpe,
          })),
        );
      }
    });
  }

  async findById(userId: UserId, id: string): Promise<Workout | null> {
    const [row] = await this.db
      .select()
      .from(workouts)
      .where(and(eq(workouts.userId, userId), eq(workouts.id, id)));
    if (!row) return null;
    const sets = await this.db
      .select()
      .from(workoutSets)
      .where(eq(workoutSets.workoutId, id))
      .orderBy(asc(workoutSets.position));
    return Workout.restore({
      id: row.id,
      userId: row.userId as UserId,
      date: DateOnly.unsafe(row.date),
      name: row.name,
      notes: row.notes,
      sets: sets.map(toSet),
    });
  }

  async delete(userId: UserId, id: string): Promise<boolean> {
    const deleted = await this.db
      .delete(workouts)
      .where(and(eq(workouts.userId, userId), eq(workouts.id, id)))
      .returning({ id: workouts.id });
    return deleted.length > 0;
  }

  async listSummaries(userId: UserId, page: { limit: number; offset: number }): Promise<WorkoutSummary[]> {
    const rows = await this.db
      .select({
        id: workouts.id,
        date: workouts.date,
        name: workouts.name,
        exerciseIds: sql<string[] | null>`array_agg(${workoutSets.exerciseId} ORDER BY ${workoutSets.position}) FILTER (WHERE ${workoutSets.id} IS NOT NULL)`,
        setCount: count(workoutSets.id),
        volume: sql<string>`COALESCE(SUM(${workoutSets.reps} * ${workoutSets.weight}), 0)`,
      })
      .from(workouts)
      .leftJoin(workoutSets, eq(workoutSets.workoutId, workouts.id))
      .where(eq(workouts.userId, userId))
      .groupBy(workouts.id)
      .orderBy(desc(workouts.date), desc(workouts.createdAt))
      .limit(page.limit)
      .offset(page.offset);
    return rows.map((r) => ({
      id: r.id,
      date: DateOnly.unsafe(r.date),
      name: r.name,
      exerciseIds: [...new Set(r.exerciseIds ?? [])],
      setCount: Number(r.setCount),
      volume: round(Number(r.volume), 2),
    }));
  }

  private scope(userId: UserId, exerciseIds: readonly string[], excludeWorkoutId?: string): SQL {
    const conditions = [eq(workoutSets.userId, userId), inArray(workoutSets.exerciseId, [...exerciseIds])];
    if (excludeWorkoutId) conditions.push(ne(workoutSets.workoutId, excludeWorkoutId));
    return and(...conditions)!;
  }

  async lastPerformances(userId: UserId, exerciseIds: readonly string[], excludeWorkoutId?: string) {
    const result = new Map<string, LastPerformance>();
    if (exerciseIds.length === 0) return result;
    const latest = await this.db
      .selectDistinctOn([workoutSets.exerciseId], {
        exerciseId: workoutSets.exerciseId,
        workoutId: workouts.id,
        date: workouts.date,
      })
      .from(workoutSets)
      .innerJoin(workouts, eq(workouts.id, workoutSets.workoutId))
      .where(this.scope(userId, exerciseIds, excludeWorkoutId))
      .orderBy(workoutSets.exerciseId, desc(workouts.date), desc(workouts.createdAt));
    if (latest.length === 0) return result;

    const sets = await this.db
      .select()
      .from(workoutSets)
      .where(
        and(
          eq(workoutSets.userId, userId),
          inArray(workoutSets.workoutId, [...new Set(latest.map((l) => l.workoutId))]),
          inArray(workoutSets.exerciseId, [...exerciseIds]),
        ),
      )
      .orderBy(asc(workoutSets.position));
    for (const l of latest) {
      result.set(l.exerciseId, {
        workoutId: l.workoutId,
        date: DateOnly.unsafe(l.date),
        sets: sets.filter((s) => s.workoutId === l.workoutId && s.exerciseId === l.exerciseId).map(toSet),
      });
    }
    return result;
  }

  async personalRecords(userId: UserId, exerciseIds: readonly string[], excludeWorkoutId?: string) {
    const result = new Map<string, PersonalRecord>();
    if (exerciseIds.length === 0) return result;
    // Misma fórmula que el dominio (Epley): peso × (1 + reps / 30), solo con reps > 0
    const rows = await this.db
      .select({
        exerciseId: workoutSets.exerciseId,
        maxWeight: sql<string | null>`MAX(${workoutSets.weight}) FILTER (WHERE ${workoutSets.reps} > 0)`,
        maxE1rm: sql<string | null>`MAX(${workoutSets.weight} * (1 + ${workoutSets.reps} / 30.0)) FILTER (WHERE ${workoutSets.reps} > 0)`,
      })
      .from(workoutSets)
      .where(this.scope(userId, exerciseIds, excludeWorkoutId))
      .groupBy(workoutSets.exerciseId);
    for (const r of rows) {
      result.set(r.exerciseId, {
        maxWeight: round(Number(r.maxWeight ?? 0), 2),
        maxE1rm: round(Number(r.maxE1rm ?? 0), 2),
      });
    }
    return result;
  }

  async exerciseUsage(userId: UserId) {
    const rows = await this.db
      .select({ exerciseId: workoutSets.exerciseId, lastUsed: max(workouts.date), setCount: count() })
      .from(workoutSets)
      .innerJoin(workouts, eq(workouts.id, workoutSets.workoutId))
      .where(eq(workoutSets.userId, userId))
      .groupBy(workoutSets.exerciseId);
    const result = new Map<string, ExerciseUsage>();
    for (const r of rows) {
      if (r.lastUsed) result.set(r.exerciseId, { lastUsed: DateOnly.unsafe(r.lastUsed), setCount: Number(r.setCount) });
    }
    return result;
  }
}
