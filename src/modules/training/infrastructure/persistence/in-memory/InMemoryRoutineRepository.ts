import type { UserId } from '@/shared/domain/UserId';
import type { RoutineRepository } from '../../../application/ports/RoutineRepository';
import { Routine } from '../../../domain/Routine';

export class InMemoryRoutineRepository implements RoutineRepository {
  readonly items = new Map<string, Routine>();

  /** Simula el borrado en cascada al eliminar un ejercicio: sale de las rutinas. */
  removeExercise(exerciseId: string) {
    for (const r of this.items.values()) {
      this.items.set(
        r.id,
        Routine.restore({
          id: r.id,
          userId: r.userId,
          name: r.name,
          notes: r.notes,
          exercises: r.exercises.filter((e) => e.exerciseId !== exerciseId),
        }),
      );
    }
  }

  async save(routine: Routine) {
    const existing = this.items.get(routine.id);
    if (existing && existing.userId !== routine.userId)
      throw new Error('La rutina pertenece a otro usuario');
    this.items.set(routine.id, routine);
  }
  async findById(userId: UserId, id: string) {
    const r = this.items.get(id);
    return r && r.userId === userId ? r : null;
  }
  async list(userId: UserId) {
    return [...this.items.values()]
      .filter((r) => r.userId === userId)
      .sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }));
  }
  async delete(userId: UserId, id: string) {
    if (!(await this.findById(userId, id))) return false;
    this.items.delete(id);
    return true;
  }
}
