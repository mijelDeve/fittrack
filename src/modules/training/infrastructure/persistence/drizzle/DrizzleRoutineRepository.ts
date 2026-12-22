import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import type { UserId } from '@/shared/domain/UserId';
import type { Database } from '@/shared/infrastructure/database/client';
import type { RoutineRepository } from '../../../application/ports/RoutineRepository';
import { Routine, type RoutineExercise } from '../../../domain/Routine';
import { routineExercises, routines } from './schema';

type ExerciseRow = typeof routineExercises.$inferSelect;
const toExercise = (r: ExerciseRow): RoutineExercise => ({
  exerciseId: r.exerciseId,
  position: r.position,
  sets: r.sets,
  reps: r.repsMin !== null && r.repsMax !== null ? { min: r.repsMin, max: r.repsMax } : null,
});

export class DrizzleRoutineRepository implements RoutineRepository {
  constructor(private readonly db: Database) {}

  async save(routine: Routine): Promise<void> {
    await this.db.transaction(async (tx) => {
      const saved = await tx
        .insert(routines)
        .values({ id: routine.id, userId: routine.userId, name: routine.name, notes: routine.notes })
        .onConflictDoUpdate({
          target: routines.id,
          set: { name: routine.name, notes: routine.notes, updatedAt: new Date() },
          setWhere: eq(routines.userId, routine.userId),
        })
        .returning({ id: routines.id });
      if (saved.length === 0) throw new Error('La rutina pertenece a otro usuario');
      await tx.delete(routineExercises).where(eq(routineExercises.routineId, routine.id));
      if (routine.exercises.length > 0) {
        await tx.insert(routineExercises).values(
          routine.exercises.map((e) => ({
            routineId: routine.id,
            userId: routine.userId,
            exerciseId: e.exerciseId,
            position: e.position,
            sets: e.sets,
            repsMin: e.reps?.min ?? null,
            repsMax: e.reps?.max ?? null,
          })),
        );
      }
    });
  }

  async findById(userId: UserId, id: string): Promise<Routine | null> {
    const [row] = await this.db
      .select()
      .from(routines)
      .where(and(eq(routines.userId, userId), eq(routines.id, id)));
    if (!row) return null;
    const exercises = await this.db
      .select()
      .from(routineExercises)
      .where(eq(routineExercises.routineId, id))
      .orderBy(asc(routineExercises.position));
    return Routine.restore({
      id: row.id,
      userId: row.userId as UserId,
      name: row.name,
      notes: row.notes,
      exercises: exercises.map(toExercise),
    });
  }

  async list(userId: UserId): Promise<Routine[]> {
    const rows = await this.db
      .select()
      .from(routines)
      .where(eq(routines.userId, userId))
      .orderBy(sql`lower(${routines.name})`, asc(routines.createdAt));
    if (rows.length === 0) return [];
    const exercises = await this.db
      .select()
      .from(routineExercises)
      .where(
        inArray(
          routineExercises.routineId,
          rows.map((r) => r.id),
        ),
      )
      .orderBy(asc(routineExercises.position));
    return rows.map((row) =>
      Routine.restore({
        id: row.id,
        userId: row.userId as UserId,
        name: row.name,
        notes: row.notes,
        exercises: exercises.filter((e) => e.routineId === row.id).map(toExercise),
      }),
    );
  }

  async delete(userId: UserId, id: string): Promise<boolean> {
    const deleted = await this.db
      .delete(routines)
      .where(and(eq(routines.userId, userId), eq(routines.id, id)))
      .returning({ id: routines.id });
    return deleted.length > 0;
  }
}
