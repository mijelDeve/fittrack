import type { DateOnly } from '@/shared/domain/DateOnly';
import type { UserId } from '@/shared/domain/UserId';
import type { BodyWeightEntry } from '../../domain/BodyWeightEntry';

export interface BodyWeightRepository {
  /** Inserta o sobrescribe el peso de ese día. */
  upsert(entry: BodyWeightEntry): Promise<void>;
  /** Entradas en orden cronológico descendente. */
  list(
    userId: UserId,
    range: { from?: DateOnly; to?: DateOnly; limit?: number },
  ): Promise<BodyWeightEntry[]>;
  delete(userId: UserId, date: DateOnly): Promise<boolean>;
}
