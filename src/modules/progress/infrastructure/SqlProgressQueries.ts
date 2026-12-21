import { sql } from 'drizzle-orm';
import type { DateOnly } from '@/shared/domain/DateOnly';
import { round } from '@/shared/domain/numbers';
import type { UserId } from '@/shared/domain/UserId';
import type { Database } from '@/shared/infrastructure/database/client';
import { DateOnly as DateOnlyValue } from '@/shared/domain/DateOnly';
import type { BodyWeightPointDto, IntakePointDto, MacroTotalsDto } from '../application/dto';
import type { Bucket } from '../domain/range';
import type { ExerciseSessionRow, ProgressQueries } from '../application/ports/ProgressQueries';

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

  async earliestDate(userId: UserId): Promise<DateOnly | null> {
    const [r] = await this.rows<{ date: string | null }>(sql`
      SELECT to_char(LEAST(
        (SELECT MIN(date) FROM workouts WHERE user_id = ${userId}),
        (SELECT MIN(date) FROM food_log_entries WHERE user_id = ${userId}),
        (SELECT MIN(date) FROM body_weight_entries WHERE user_id = ${userId})
      ), 'YYYY-MM-DD') AS date`);
    return r?.date ? DateOnlyValue.unsafe(r.date) : null;
  }

  async bodyWeightSeries(
    userId: UserId,
    from: DateOnly,
    to: DateOnly,
    bucket: Bucket,
  ): Promise<BodyWeightPointDto[]> {
    if (bucket === 'week') {
      const rows = await this.rows<{ date: string; weight: string }>(sql`
        SELECT to_char(date_trunc('week', date)::date, 'YYYY-MM-DD') AS date, AVG(weight) AS weight
        FROM body_weight_entries
        WHERE user_id = ${userId} AND date BETWEEN ${from.value} AND ${to.value}
        GROUP BY 1 ORDER BY 1`);
      return rows.map((r) => ({ date: r.date, weight: round(Number(r.weight), 2), avg7: null }));
    }
    // La media móvil se calcula con los 6 días previos al rango para que el inicio sea correcto
    const rows = await this.rows<{ date: string; weight: string; avg7: string }>(sql`
      SELECT to_char(date, 'YYYY-MM-DD') AS date, weight, avg7 FROM (
        SELECT date, weight,
               AVG(weight) OVER (ORDER BY date RANGE BETWEEN INTERVAL '6 days' PRECEDING AND CURRENT ROW) AS avg7
        FROM body_weight_entries
        WHERE user_id = ${userId} AND date BETWEEN (${from.value}::date - 6) AND ${to.value}
      ) s
      WHERE date >= ${from.value}
      ORDER BY date`);
    return rows.map((r) => ({
      date: r.date,
      weight: Number(r.weight),
      avg7: round(Number(r.avg7), 2),
    }));
  }

  async intakeSeries(
    userId: UserId,
    from: DateOnly,
    to: DateOnly,
    bucket: Bucket,
  ): Promise<IntakePointDto[]> {
    const daily = sql`
      SELECT date, SUM(kcal) AS kcal, SUM(protein) AS protein, SUM(carbs) AS carbs, SUM(fat) AS fat
      FROM food_log_entries
      WHERE user_id = ${userId} AND date BETWEEN ${from.value} AND ${to.value}
      GROUP BY date`;
    const query =
      bucket === 'week'
        ? sql`SELECT to_char(date_trunc('week', date)::date, 'YYYY-MM-DD') AS date,
                 AVG(kcal) AS kcal, AVG(protein) AS protein, AVG(carbs) AS carbs, AVG(fat) AS fat
               FROM (${daily}) d GROUP BY 1 ORDER BY 1`
        : sql`SELECT to_char(date, 'YYYY-MM-DD') AS date, kcal, protein, carbs, fat FROM (${daily}) d ORDER BY date`;
    const rows =
      await this.rows<Record<'date' | 'kcal' | 'protein' | 'carbs' | 'fat', string>>(query);
    return rows.map((r) => ({
      date: r.date,
      kcal: round(Number(r.kcal), 0),
      protein: round(Number(r.protein), 1),
      carbs: round(Number(r.carbs), 1),
      fat: round(Number(r.fat), 1),
    }));
  }

  async weeklyTraining(userId: UserId, from: DateOnly, to: DateOnly) {
    const rows = await this.rows<{ week: string; workouts: string; volume: string }>(sql`
      WITH weeks AS (
        SELECT generate_series(date_trunc('week', ${from.value}::date), date_trunc('week', ${to.value}::date), INTERVAL '1 week')::date AS week
      ),
      per_workout AS (
        SELECT w.id, date_trunc('week', w.date)::date AS week, COALESCE(SUM(s.reps * s.weight), 0) AS volume
        FROM workouts w LEFT JOIN workout_sets s ON s.workout_id = w.id
        WHERE w.user_id = ${userId} AND w.date BETWEEN ${from.value} AND ${to.value}
        GROUP BY w.id, w.date
      )
      SELECT to_char(weeks.week, 'YYYY-MM-DD') AS week, COUNT(p.id) AS workouts, COALESCE(SUM(p.volume), 0) AS volume
      FROM weeks LEFT JOIN per_workout p ON p.week = weeks.week
      GROUP BY weeks.week ORDER BY weeks.week`);
    return rows.map((r) => ({
      week: r.week,
      workouts: Number(r.workouts),
      volume: round(Number(r.volume), 0),
    }));
  }

  async setsByMuscleGroup(userId: UserId, from: DateOnly, to: DateOnly) {
    const rows = await this.rows<{ group: string; sets: string }>(sql`
      SELECT e.muscle_group AS group, COUNT(*) AS sets
      FROM workout_sets s
      JOIN workouts w ON w.id = s.workout_id
      JOIN exercises e ON e.id = s.exercise_id
      WHERE s.user_id = ${userId} AND w.date BETWEEN ${from.value} AND ${to.value}
      GROUP BY e.muscle_group ORDER BY sets DESC, e.muscle_group`);
    return rows.map((r) => ({ group: r.group, sets: Number(r.sets) }));
  }

  async exercisesWithHistory(userId: UserId) {
    return this.rows<{ id: string; name: string }>(sql`
      SELECT e.id, e.name FROM exercises e
      JOIN workout_sets s ON s.exercise_id = e.id
      JOIN workouts w ON w.id = s.workout_id
      WHERE e.user_id = ${userId}
      GROUP BY e.id, e.name ORDER BY MAX(w.date) DESC, e.name`);
  }

  async exerciseSessions(userId: UserId, exerciseId: string): Promise<ExerciseSessionRow[]> {
    // 1RM estimado con la misma fórmula del dominio de entrenamiento (Epley)
    const rows = await this.rows<{
      date: string;
      max_weight: string | null;
      e1rm: string | null;
      volume: string;
    }>(sql`
      SELECT to_char(w.date, 'YYYY-MM-DD') AS date,
             MAX(s.weight) FILTER (WHERE s.reps > 0) AS max_weight,
             MAX(s.weight * (1 + s.reps / 30.0)) FILTER (WHERE s.reps > 0) AS e1rm,
             SUM(s.reps * s.weight) AS volume
      FROM workout_sets s JOIN workouts w ON w.id = s.workout_id
      WHERE s.user_id = ${userId} AND s.exercise_id = ${exerciseId}
      GROUP BY w.id, w.date, w.created_at
      ORDER BY w.date, w.created_at`);
    return rows.map((r) => ({
      date: r.date,
      maxWeight: round(Number(r.max_weight ?? 0), 2),
      e1rm: round(Number(r.e1rm ?? 0), 1),
      volume: round(Number(r.volume), 0),
    }));
  }
}
