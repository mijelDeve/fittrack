import type { UserId } from '@/shared/domain/UserId';
import type { Food } from '../../domain/Food';

export interface FoodRepository {
  list(userId: UserId): Promise<Food[]>;
  findById(userId: UserId, id: string): Promise<Food | null>;
  save(food: Food): Promise<void>;
  saveMany(foods: readonly Food[]): Promise<void>;
  /** Borra el alimento; las entradas del diario conservan su instantánea. */
  delete(userId: UserId, id: string): Promise<boolean>;
}
