import type { DateOnly } from '@/shared/domain/DateOnly';
import type { UserId } from '@/shared/domain/UserId';
import type { MacroTotalsDto } from '../dto';

/** Consultas de lectura (agregaciones en SQL) sobre los datos de los demás módulos. */
export interface ProgressQueries {
  intakeForDay(userId: UserId, date: DateOnly): Promise<MacroTotalsDto>;
  /** Fechas (AAAA-MM-DD) con al menos un entreno en el rango. */
  trainedDates(userId: UserId, from: DateOnly, to: DateOnly): Promise<string[]>;
  trainingTotals(
    userId: UserId,
    from: DateOnly,
    to: DateOnly,
  ): Promise<{ workouts: number; volume: number }>;
  latestBodyWeights(
    userId: UserId,
    limit: number,
  ): Promise<Array<{ date: string; weight: number }>>;
  /** Fechas con entreno o comida registrada desde `since`. */
  activityDates(userId: UserId, since: DateOnly): Promise<string[]>;
}
