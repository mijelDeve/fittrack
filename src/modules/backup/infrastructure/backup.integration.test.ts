import { sql } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import type { UserId } from '@/shared/domain/UserId';
import { CryptoIdGenerator } from '@/shared/infrastructure/CryptoIdGenerator';
import {
  closeTestDb,
  getTestDb,
  insertTestUser,
  resetTestDb,
} from '@/shared/infrastructure/testing/database';
import { FixedClock } from '@/shared/infrastructure/testing/FixedClock';
import { ExportData } from '../application/use-cases/ExportData';
import { ImportData } from '../application/use-cases/ImportData';
import type { BackupData } from '../domain/BackupData';
import { SqlBackupStore } from './SqlBackupStore';

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const ana = uid(1) as UserId;
const luis = uid(2) as UserId;
const db = getTestDb();
const store = new SqlBackupStore(db);
const exportData = new ExportData({ store, clock: new FixedClock() });
const importData = new ImportData({ store, ids: new CryptoIdGenerator() });

const sample: BackupData = {
  goals: { kcal: 2500, protein: 180, carbs: 280, fat: 70, weightUnit: 'lb' },
  exercises: [
    { id: 'a', name: 'Banca', muscleGroup: 'chest' },
    { id: 'b', name: 'Sentadilla', muscleGroup: 'legs' },
  ],
  workouts: [
    {
      id: 'w1',
      date: '2026-12-01',
      name: 'Pierna',
      notes: 'buen día',
      sets: [
        { exerciseId: 'b', reps: 5, weight: 120.5, rpe: 8.5 },
        { exerciseId: 'a', reps: 8, weight: 80, rpe: null },
      ],
    },
  ],
  routines: [
    {
      id: 'r',
      name: 'Pierna',
      notes: 'pesado',
      exercises: [
        { exerciseId: 'b', sets: 5, repsMin: 5, repsMax: 5 },
        { exerciseId: 'a', sets: 3, repsMin: null, repsMax: null },
      ],
    },
  ],
  foods: [
    { id: 'f', name: 'Avena', kcal: 389, protein: 16.9, carbs: 66.3, fat: 6.9, servingGrams: 40 },
  ],
  foodLog: [
    {
      date: '2026-12-01',
      meal: 'desayuno',
      foodId: 'f',
      name: 'Avena',
      grams: 40,
      kcal: 155.6,
      protein: 6.76,
      carbs: 26.52,
      fat: 2.76,
    },
    {
      date: '2026-12-01',
      meal: 'snack',
      foodId: null,
      name: 'Batido',
      grams: null,
      kcal: 250,
      protein: 30,
      carbs: 10,
      fat: 5,
    },
  ],
  bodyWeight: [
    { date: '2026-12-01', weight: 80.25 },
    { date: '2026-12-02', weight: 80.1 },
  ],
  energyProfile: {
    sex: 'female',
    birthDate: '1994-03-08',
    heightCm: 164.5,
    activityLevel: 'light',
    goal: 'lose_moderate',
  },
};

const withoutIds = (d: BackupData) => ({
  goals: d.goals,
  bodyWeight: d.bodyWeight,
  energyProfile: d.energyProfile,
  exercises: d.exercises.map(({ name, muscleGroup }) => ({ name, muscleGroup })),
  workouts: d.workouts.map(({ id: _id, sets, ...w }) => ({
    ...w,
    sets: sets.map(({ exerciseId, ...s }) => ({
      ...s,
      exercise: d.exercises.find((e) => e.id === exerciseId)?.name,
    })),
  })),
  routines: d.routines.map(({ id: _id, exercises, ...r }) => ({
    ...r,
    exercises: exercises.map(({ exerciseId, ...e }) => ({
      ...e,
      exercise: d.exercises.find((x) => x.id === exerciseId)?.name,
    })),
  })),
  foods: d.foods.map(({ id: _id, ...f }) => f),
  foodLog: d.foodLog.map(({ foodId, ...e }) => ({
    ...e,
    food: d.foods.find((f) => f.id === foodId)?.name ?? null,
  })),
});

describe('respaldo', () => {
  beforeEach(async () => {
    await resetTestDb();
    await insertTestUser(ana, 'ana');
    await insertTestUser(luis, 'luis');
  });
  afterAll(closeTestDb);

  it('importar y exportar conserva todos los datos con ids nuevos', async () => {
    const imported = await importData.execute(ana, sample);
    expect(imported).toEqual({
      ok: true,
      value: { exercises: 2, workouts: 1, routines: 1, foods: 1, foodLog: 2, bodyWeight: 2 },
    });

    const doc = await exportData.execute(ana);
    expect(doc).toMatchObject({
      format: 'fittrack-backup',
      version: 1,
      exportedAt: '2026-12-21T12:00:00.000Z',
    });
    expect(withoutIds(doc)).toEqual(withoutIds(sample));
    expect(doc.exercises.map((e) => e.id)).not.toContain('a');
  });

  it('reemplaza los datos previos del usuario y no toca los de otros', async () => {
    await importData.execute(luis, sample);
    await importData.execute(ana, sample);
    const replacement: BackupData = {
      ...sample,
      goals: null,
      workouts: [],
      routines: [],
      foodLog: [],
      bodyWeight: [{ date: '2026-12-10', weight: 79 }],
    };
    await importData.execute(ana, replacement);

    const after = await exportData.execute(ana);
    expect(after.goals).toBeNull();
    expect(after.workouts).toEqual([]);
    expect(after.routines).toEqual([]);
    expect(after.bodyWeight).toEqual([{ date: '2026-12-10', weight: 79 }]);
    expect(after.energyProfile).toEqual(sample.energyProfile);
    expect(withoutIds(await exportData.execute(luis))).toEqual(withoutIds(sample));
  });

  it('el perfil energético se reemplaza con null y se conserva si el respaldo no lo trae', async () => {
    await importData.execute(ana, sample);
    const { energyProfile: _omit, ...legacy } = sample;
    await importData.execute(ana, legacy);
    expect((await exportData.execute(ana)).energyProfile).toEqual(sample.energyProfile);
    await importData.execute(ana, { ...sample, energyProfile: null });
    expect((await exportData.execute(ana)).energyProfile).toBeNull();
  });

  it('un respaldo incoherente no borra nada', async () => {
    await importData.execute(ana, sample);
    const broken: BackupData = {
      ...sample,
      foodLog: [{ ...sample.foodLog[0]!, foodId: 'no-existe' }],
    };
    const result = await importData.execute(ana, broken);
    expect(result.ok).toBe(false);
    const { rows } = await db.execute(
      sql`SELECT count(*)::int AS n FROM workouts WHERE user_id = ${ana}`,
    );
    expect(rows[0]).toEqual({ n: 1 });
  });
});
