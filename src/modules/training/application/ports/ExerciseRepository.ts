import type { UserId } from '@/shared/domain/UserId';
import type { Exercise } from '../../domain/Exercise';

export interface ExerciseRepository {
  list(userId: UserId): Promise<Exercise[]>;
  findById(userId: UserId, id: string): Promise<Exercise | null>;
  findByIds(userId: UserId, ids: readonly string[]): Promise<Exercise[]>;
  findByNameKey(userId: UserId, nameKey: string): Promise<Exercise | null>;
  save(exercise: Exercise): Promise<void>;
  saveMany(exercises: readonly Exercise[]): Promise<void>;
  /** Borra el ejercicio y sus series del historial. */
  delete(userId: UserId, id: string): Promise<boolean>;
}
