import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { DateOnly } from '@/shared/domain/DateOnly';
import type { UserId } from '@/shared/domain/UserId';
import { closeTestDb, getTestDb, insertTestUser, resetTestDb } from '@/shared/infrastructure/testing/database';
import { Exercise } from '../../../domain/Exercise';
import { computeRecord } from '../../../domain/PersonalRecords';
import { Workout, type WorkoutSetInput } from '../../../domain/Workout';
import { DrizzleExerciseRepository } from './DrizzleExerciseRepository';
import { DrizzleWorkoutRepository } from './DrizzleWorkoutRepository';

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const ana = uid(1) as UserId;
const luis = uid(2) as UserId;

function workout(id: string, userId: UserId, date: string, sets: WorkoutSetInput[]) {
  const r = Workout.create({ id, userId, date: DateOnly.unsafe(date), name: 'W', sets });
  if (!r.ok) throw new Error(r.error.message);
  return r.value;
}

describe('Drizzle training repositories', () => {
  const exercises = new DrizzleExerciseRepository(getTestDb());
  const workouts = new DrizzleWorkoutRepository(getTestDb());
  const bench = uid(101);
  const squat = uid(102);

  beforeEach(async () => {
    await resetTestDb();
    await insertTestUser(ana, 'ana');
    await insertTestUser(luis, 'luis');
    await exercises.saveMany([
      Exercise.restore({ id: bench, userId: ana, name: 'Banca', muscleGroup: 'chest' }),
      Exercise.restore({ id: squat, userId: ana, name: 'Sentadilla', muscleGroup: 'legs' }),
    ]);
  });
  afterAll(closeTestDb);

  it('ejercicios: unicidad por usuario, búsqueda por clave y aislamiento', async () => {
    expect((await exercises.findByNameKey(ana, 'banca'))?.id).toBe(bench);
    expect(await exercises.findById(luis, bench)).toBeNull();
    expect(await exercises.findByIds(luis, [bench, squat])).toEqual([]);
    await expect(
      exercises.save(Exercise.restore({ id: uid(103), userId: ana, name: 'BANCA', muscleGroup: 'chest' })),
    ).rejects.toThrow();
    expect(await exercises.delete(luis, bench)).toBe(false);
  });

  it('guarda, reemplaza series y borra entrenos', async () => {
    const w = workout(uid(201), ana, '2026-12-10', [
      { exerciseId: bench, reps: 8, weight: 80 },
      { exerciseId: squat, reps: 5, weight: 120.5, rpe: 8.5 },
    ]);
    await workouts.save(w);
    const loaded = await workouts.findById(ana, w.id);
    expect(loaded?.sets).toEqual(w.sets);
    expect(loaded?.date.value).toBe('2026-12-10');

    await workouts.save(workout(w.id, ana, '2026-12-11', [{ exerciseId: bench, reps: 3, weight: 90 }]));
    expect((await workouts.findById(ana, w.id))?.sets).toHaveLength(1);

    expect(await workouts.findById(luis, w.id)).toBeNull();
    expect(await workouts.delete(luis, w.id)).toBe(false);
    await expect(workouts.save(workout(w.id, luis, '2026-12-11', [{ exerciseId: bench, reps: 1, weight: 1 }]))).rejects.toThrow();
    expect(await workouts.delete(ana, w.id)).toBe(true);
    expect(await workouts.findById(ana, w.id)).toBeNull();
  });

  it('resúmenes, última vez, récords y uso', async () => {
    const sets1 = [
      { exerciseId: bench, reps: 5, weight: 100 },
      { exerciseId: bench, reps: 0, weight: 120 },
    ];
    const sets2 = [
      { exerciseId: bench, reps: 8, weight: 80 },
      { exerciseId: bench, reps: 8, weight: 82.5 },
      { exerciseId: squat, reps: 5, weight: 140 },
    ];
    await workouts.save(workout(uid(201), ana, '2026-12-10', sets1));
    await workouts.save(workout(uid(202), ana, '2026-12-12', sets2));

    const summaries = await workouts.listSummaries(ana, { limit: 10, offset: 0 });
    expect(summaries.map((s) => [s.date.value, s.setCount, s.volume, s.exerciseIds])).toEqual([
      ['2026-12-12', 3, 2000, [bench, squat]],
      ['2026-12-10', 2, 500, [bench]],
    ]);
    expect(await workouts.listSummaries(luis, { limit: 10, offset: 0 })).toEqual([]);

    const last = await workouts.lastPerformances(ana, [bench, squat]);
    expect(last.get(bench)?.date.value).toBe('2026-12-12');
    expect(last.get(bench)?.sets.map((s) => s.weight)).toEqual([80, 82.5]);
    const lastExcluding = await workouts.lastPerformances(ana, [bench], uid(202));
    expect(lastExcluding.get(bench)?.date.value).toBe('2026-12-10');

    // Los récords en SQL deben coincidir con el cálculo de dominio
    const records = await workouts.personalRecords(ana, [bench]);
    expect(records.get(bench)).toEqual(computeRecord([...sets1, ...sets2].filter((s) => s.exerciseId === bench)));
    expect((await workouts.personalRecords(luis, [bench])).size).toBe(0);

    const usage = await workouts.exerciseUsage(ana);
    expect(usage.get(bench)).toEqual({ lastUsed: DateOnly.unsafe('2026-12-12'), setCount: 4 });

    // Borrar un ejercicio elimina sus series
    await exercises.delete(ana, squat);
    expect((await workouts.findById(ana, uid(202)))?.sets).toHaveLength(2);
  });
});
