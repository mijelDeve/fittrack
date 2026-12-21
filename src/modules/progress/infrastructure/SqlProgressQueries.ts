import { sql } from 'drizzle-orm';
import type { DateOnly } from '@/shared/domain/DateOnly';
import { round } from '@/shared/domain/numbers';
import type { UserId } from '@/shared/domain/UserId';
import type { Database } from '@/shared/infrastructure/database/client';
import type { MacroTotalsDto } from '../application/dto';
import type { ProgressQueries } from '../application/ports/ProgressQueries';

/**
 * Query service de solo lectura. Consulta las tablas por su nombre (su contrato es el esquema SQL),
 * sin importar el código interno de los módulos training, nutrition o body-metrics.
 */
export class SqlProgressQueries implements ProgressQueries {
  constructor(private readonly db: Database) {}

  private async rows<T>(query: ReturnType<typeof sql>): Promise<T[]> {
    return (await this.db.execute(query)).rows as T[];
  }

  async intakeForDay(userId: UserId, date: DateOnly): Promise<MacroTotalsDto> {
    const [r] = await this.rows<{ kcal: string; protein: string; carbs: string; fat: string }>(sql`
      SELECT COALESCE(SUM(kcal), 0) AS kcal, COALESCE(SUM(protein), 0) AS protein,
             COALESCE(SUM(carbs), 0) AS carbs, COALESCE(SUM(fat), 0) AS fat
      FROM food_log_entries WHERE user_id = ${userId} AND date = ${date.value}`);
    return {
      kcal: round(Number(r?.kcal ?? 0), 1),
      protein: round(Number(r?.protein ?? 0), 1),
      carbs: round(Number(r?.carbs ?? 0), 1),
      fat: round(Number(r?.fat ?? 0), 1),
    };
  }

  async trainedDates(userId: UserId, from: DateOnly, to: DateOnly): Promise<string[]> {
    const rows = await this.rows<{ date: string }>(sql`
      SELECT DISTINCT to_char(date, 'YYYY-MM-DD') AS date FROM workouts
      WHERE user_id = ${userId} AND date BETWEEN ${from.value} AND ${to.value}`);
    return rows.map((r) => r.date);
  }

  async trainingTotals(userId: UserId, from: DateOnly, to: DateOnly) {
    const [r] = await this.rows<{ workouts: string; volume: string }>(sql`
      SELECT COUNT(DISTINCT w.id) AS workouts, COALESCE(SUM(s.reps * s.weight), 0) AS volume
      FROM workouts w LEFT JOIN workout_sets s ON s.workout_id = w.id
      WHERE w.user_id = ${userId} AND w.date BETWEEN ${from.value} AND ${to.value}`);
    return { workouts: Number(r?.workouts ?? 0), volume: round(Number(r?.volume ?? 0), 1) };
  }

  async latestBodyWeights(userId: UserId, limit: number) {
    const rows = await this.rows<{ date: string; weight: string }>(sql`
      SELECT to_char(date, 'YYYY-MM-DD') AS date, weight FROM body_weight_entries
      WHERE user_id = ${userId} ORDER BY date DESC LIMIT ${limit}`);
    return rows.map((r) => ({ date: r.date, weight: Number(r.weight) }));
  }

  async activityDates(userId: UserId, since: DateOnly): Promise<string[]> {
    const rows = await this.rows<{ date: string }>(sql`
      SELECT to_char(date, 'YYYY-MM-DD') AS date FROM workouts WHERE user_id = ${userId} AND date >= ${since.value}
      UNION
      SELECT to_char(date, 'YYYY-MM-DD') AS date FROM food_log_entries WHERE user_id = ${userId} AND date >= ${since.value}`);
    return rows.map((r) => r.date);
  }
}
