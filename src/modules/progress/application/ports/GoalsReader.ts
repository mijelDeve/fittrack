import type { UserId } from '@/shared/domain/UserId';
import type { GoalsSnapshot } from '../dto';

/** Objetivos del usuario (los aporta el módulo de nutrición a través del composition-root). */
export interface GoalsReader {
  getGoals(userId: UserId): Promise<GoalsSnapshot>;
}
