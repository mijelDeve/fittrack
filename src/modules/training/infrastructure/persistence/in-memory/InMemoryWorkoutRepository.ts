import { totalVolume } from '../../../domain/calculations';
import { computeRecord, type PersonalRecord } from '../../../domain/PersonalRecords';
import { Workout } from '../../../domain/Workout';
import type { UserId } from '@/shared/domain/UserId';
import type {
  ExerciseUsage,
  LastPerformance,
  WorkoutRepository,
  WorkoutSummary,
} from '../../../application/ports/WorkoutRepository';

export class InMemoryWorkoutRepository implements WorkoutRepository {
  readonly items = new Map<string, Workout>();
  private order = 0;
  private readonly createdOrder = new Map<string, number>();

  private byUser(userId: UserId) {
    return [...this.items.values()]
      .filter((w) => w.userId === userId)
      .sort(
        (a, b) =>
          b.date.compare(a.date) ||
          (this.createdOrder.get(b.id) ?? 0) - (this.createdOrder.get(a.id) ?? 0),
      );
  }

  /** Simula el borrado en cascada de series al eliminar un ejercicio. */
  removeExercise(exerciseId: string) {
    for (const w of this.items.values()) {
      const sets = w.sets.filter((s) => s.exerciseId !== exerciseId);
      this.items.set(
        w.id,
        Workout.restore({
          id: w.id,
          userId: w.userId,
          date: w.date,
          name: w.name,
          notes: w.notes,
          sets: [...sets],
        }),
      );
    }
  }

  async save(workout: Workout) {
    const existing = this.items.get(workout.id);
    if (existing && existing.userId !== workout.userId)
      throw new Error('El entreno pertenece a otro usuario');
    if (!this.createdOrder.has(workout.id)) this.createdOrder.set(workout.id, ++this.order);
    this.items.set(workout.id, workout);
  }
  async findById(userId: UserId, id: string) {
    const w = this.items.get(id);
    return w && w.userId === userId ? w : null;
  }
  async delete(userId: UserId, id: string) {
    if (!(await this.findById(userId, id))) return false;
    this.items.delete(id);
    return true;
  }
  async listSummaries(
    userId: UserId,
    page: { limit: number; offset: number },
  ): Promise<WorkoutSummary[]> {
    return this.byUser(userId)
      .slice(page.offset, page.offset + page.limit)
      .map((w) => ({
        id: w.id,
        date: w.date,
        name: w.name,
        exerciseIds: w.exerciseIds(),
        setCount: w.sets.length,
        volume: totalVolume(w.sets),
      }));
  }
  async lastPerformances(
    userId: UserId,
    exerciseIds: readonly string[],
    excludeWorkoutId?: string,
  ) {
    const result = new Map<string, LastPerformance>();
    for (const id of exerciseIds) {
      const w = this.byUser(userId).find(
        (w) => w.id !== excludeWorkoutId && w.sets.some((s) => s.exerciseId === id),
      );
      if (w)
        result.set(id, {
          workoutId: w.id,
          date: w.date,
          sets: w.sets.filter((s) => s.exerciseId === id),
        });
    }
    return result;
  }
  async personalRecords(userId: UserId, exerciseIds: readonly string[], excludeWorkoutId?: string) {
    const result = new Map<string, PersonalRecord>();
    for (const id of exerciseIds) {
      const sets = this.byUser(userId)
        .filter((w) => w.id !== excludeWorkoutId)
        .flatMap((w) => w.sets.filter((s) => s.exerciseId === id));
      if (sets.length > 0) result.set(id, computeRecord(sets));
    }
    return result;
  }
  async exerciseUsage(userId: UserId) {
    const result = new Map<string, ExerciseUsage>();
    for (const w of this.byUser(userId).reverse()) {
      for (const s of w.sets) {
        const current = result.get(s.exerciseId);
        result.set(s.exerciseId, { lastUsed: w.date, setCount: (current?.setCount ?? 0) + 1 });
      }
    }
    return result;
  }
}
