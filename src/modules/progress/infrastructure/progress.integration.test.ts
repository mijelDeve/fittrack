import { sql } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { DateOnly } from '@/shared/domain/DateOnly';
import type { UserId } from '@/shared/domain/UserId';
import {
  closeTestDb,
  getTestDb,
  insertTestUser,
  resetTestDb,
} from '@/shared/infrastructure/testing/database';
import { SqlProgressQueries } from './SqlProgressQueries';

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const ana = uid(1) as UserId;
const luis = uid(2) as UserId;
const d = (s: string) => DateOnly.unsafe(s);
const db = getTestDb();

async function workout(
  id: string,
  userId: string,
  date: string,
  sets: Array<[exercise: string, reps: number, weight: number]>,
) {
  await db.execute(
    sql`INSERT INTO workouts (id, user_id, date) VALUES (${id}, ${userId}, ${date})`,
  );
  for (const [i, [exercise, reps, weight]] of sets.entries()) {
    await db.execute(sql`INSERT INTO workout_sets (workout_id, exercise_id, user_id, position, reps, weight)
      VALUES (${id}, ${exercise}, ${userId}, ${i}, ${reps}, ${weight})`);
  }
}

describe('SqlProgressQueries', () => {
  const q = new SqlProgressQueries(db);
  const bench = uid(100);
  const squat = uid(101);

  beforeEach(async () => {
    await resetTestDb();
    await insertTestUser(ana, 'ana');
    await insertTestUser(luis, 'luis');
    await db.execute(sql`INSERT INTO exercises (id, user_id, name, name_key, muscle_group) VALUES
      (${bench}, ${ana}, 'Banca', 'banca', 'chest'), (${squat}, ${ana}, 'Sentadilla', 'sentadilla', 'legs')`);
  });
  afterAll(closeTestDb);

  it('peso: media móvil de 7 días usando datos previos al rango, y media semanal', async () => {
    for (const [date, w] of [
      ['2026-12-01', 80],
      ['2026-12-05', 82],
      ['2026-12-08', 81],
      ['2026-12-09', 79],
    ] as const) {
      await db.execute(
        sql`INSERT INTO body_weight_entries (user_id, date, weight) VALUES (${ana}, ${date}, ${w})`,
      );
    }
    await db.execute(
      sql`INSERT INTO body_weight_entries (user_id, date, weight) VALUES (${luis}, '2026-12-08', 120)`,
    );
    const daily = await q.bodyWeightSeries(ana, d('2026-12-07'), d('2026-12-21'), 'day');
    // 08: media de 05 y 08 (01 queda fuera de la ventana de 7 días); 09: media de 05, 08 y 09
    expect(daily).toEqual([
      { date: '2026-12-08', weight: 81, avg7: 81.5 },
      { date: '2026-12-09', weight: 79, avg7: 80.67 },
    ]);
    const weekly = await q.bodyWeightSeries(ana, d('2026-11-30'), d('2026-12-21'), 'week');
    expect(weekly).toEqual([
      { date: '2026-11-30', weight: 81, avg7: null },
      { date: '2026-12-07', weight: 80, avg7: null },
    ]);
    expect((await q.earliestDate(ana))?.value).toBe('2026-12-01');
    expect(await q.latestBodyWeights(ana, 2)).toEqual([
      { date: '2026-12-09', weight: 79 },
      { date: '2026-12-08', weight: 81 },
    ]);
  });

  it('nutrición: totales diarios y media diaria por semana', async () => {
    await db.execute(sql`INSERT INTO food_log_entries (id, user_id, date, meal, name, kcal, protein, carbs, fat) VALUES
      (${uid(201)}, ${ana}, '2026-12-14', 'cena', 'a', 1000, 50, 100, 30),
      (${uid(202)}, ${ana}, '2026-12-14', 'snack', 'b', 500, 10, 50, 20),
      (${uid(203)}, ${ana}, '2026-12-16', 'cena', 'c', 2500, 150, 250, 80),
      (${uid(204)}, ${luis}, '2026-12-16', 'cena', 'x', 9000, 0, 0, 0)`);
    expect(await q.intakeSeries(ana, d('2026-12-10'), d('2026-12-21'), 'day')).toEqual([
      { date: '2026-12-14', kcal: 1500, protein: 60, carbs: 150, fat: 50 },
      { date: '2026-12-16', kcal: 2500, protein: 150, carbs: 250, fat: 80 },
    ]);
    expect(await q.intakeSeries(ana, d('2026-12-01'), d('2026-12-21'), 'week')).toEqual([
      { date: '2026-12-14', kcal: 2000, protein: 105, carbs: 200, fat: 65 },
    ]);
    expect((await q.intakeForDay(ana, d('2026-12-14'))).kcal).toBe(1500);
  });

  it('entrenamiento: semanas vacías incluidas, grupos musculares y sesiones por ejercicio', async () => {
    await workout(uid(301), ana, '2026-12-01', [
      [bench, 5, 100],
      [squat, 5, 120],
    ]);
    await workout(uid(302), ana, '2026-12-03', [[bench, 8, 90]]);
    await workout(uid(303), ana, '2026-12-17', [
      [bench, 3, 105],
      [bench, 0, 110],
    ]);

    const weeks = await q.weeklyTraining(ana, d('2026-12-01'), d('2026-12-21'));
    expect(weeks).toEqual([
      { week: '2026-11-30', workouts: 2, volume: 1820 },
      { week: '2026-12-07', workouts: 0, volume: 0 },
      { week: '2026-12-14', workouts: 1, volume: 315 },
      { week: '2026-12-21', workouts: 0, volume: 0 }, // el 21 es lunes: su semana entra en el rango
    ]);
    expect(await q.weeklyTraining(luis, d('2026-12-01'), d('2026-12-07'))).toEqual([
      { week: '2026-11-30', workouts: 0, volume: 0 },
      { week: '2026-12-07', workouts: 0, volume: 0 },
    ]);
    expect(await q.setsByMuscleGroup(ana, d('2026-12-01'), d('2026-12-21'))).toEqual([
      { group: 'chest', sets: 4 },
      { group: 'legs', sets: 1 },
    ]);
    expect((await q.exercisesWithHistory(ana)).map((e) => e.name)).toEqual(['Banca', 'Sentadilla']);
    expect(await q.exercisesWithHistory(luis)).toEqual([]);
    expect(await q.exerciseSessions(ana, bench)).toEqual([
      { date: '2026-12-01', maxWeight: 100, e1rm: 116.7, volume: 500 },
      { date: '2026-12-03', maxWeight: 90, e1rm: 114, volume: 720 },
      { date: '2026-12-17', maxWeight: 105, e1rm: 115.5, volume: 315 },
    ]);
    expect(await q.exerciseSessions(luis, bench)).toEqual([]);
    expect(await q.trainedDates(ana, d('2026-11-30'), d('2026-12-06'))).toEqual(
      expect.arrayContaining(['2026-12-01', '2026-12-03']),
    );
    expect(await q.trainingTotals(ana, d('2026-11-30'), d('2026-12-06'))).toEqual({
      workouts: 2,
      volume: 1820,
    });
  });
});
