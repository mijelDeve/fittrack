import type { UserId } from '@/shared/domain/UserId';
import type { Routine } from '../../domain/Routine';

export interface RoutineRepository {
  save(routine: Routine): Promise<void>;
  findById(userId: UserId, id: string): Promise<Routine | null>;
  /** Rutinas del usuario ordenadas por nombre. */
  list(userId: UserId): Promise<Routine[]>;
  delete(userId: UserId, id: string): Promise<boolean>;
}
