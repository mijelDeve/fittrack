import type { DateOnly } from '@/shared/domain/DateOnly';
import type { UserId } from '@/shared/domain/UserId';
import type { FoodLogEntry } from '../../domain/FoodLogEntry';

export interface FoodLogRepository {
  listByDate(userId: UserId, date: DateOnly): Promise<FoodLogEntry[]>;
  findById(userId: UserId, id: string): Promise<FoodLogEntry | null>;
  save(entry: FoodLogEntry): Promise<void>;
  saveMany(entries: readonly FoodLogEntry[]): Promise<void>;
  delete(userId: UserId, id: string): Promise<boolean>;
  /** Nº de entradas por alimento. */
  foodUsage(userId: UserId): Promise<Map<string, number>>;
}
