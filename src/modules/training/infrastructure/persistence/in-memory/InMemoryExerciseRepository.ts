import type { UserId } from '@/shared/domain/UserId';
import type { Exercise } from '../../../domain/Exercise';
import type { ExerciseRepository } from '../../../application/ports/ExerciseRepository';

export class InMemoryExerciseRepository implements ExerciseRepository {
  readonly items = new Map<string, Exercise>();
  /** Se invoca al borrar, para simular el ON DELETE CASCADE de las series. */
  onDelete?: (id: string) => void;

  async list(userId: UserId) {
    return [...this.items.values()].filter((e) => e.userId === userId);
  }
  async findById(userId: UserId, id: string) {
    const e = this.items.get(id);
    return e && e.userId === userId ? e : null;
  }
  async findByIds(userId: UserId, ids: readonly string[]) {
    return ids
      .map((id) => this.items.get(id))
      .filter((e): e is Exercise => !!e && e.userId === userId);
  }
  async findByNameKey(userId: UserId, nameKey: string) {
    return (await this.list(userId)).find((e) => e.nameKey === nameKey) ?? null;
  }
  async save(exercise: Exercise) {
    const existing = this.items.get(exercise.id);
    if (existing && existing.userId !== exercise.userId) throw new Error('otro usuario');
    this.items.set(exercise.id, exercise);
  }
  async saveMany(list: readonly Exercise[]) {
    for (const e of list) await this.save(e);
  }
  async delete(userId: UserId, id: string) {
    if (!(await this.findById(userId, id))) return false;
    this.items.delete(id);
    this.onDelete?.(id);
    return true;
  }
}
