import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import type { UserId } from '@/shared/domain/UserId';
import { closeTestDb, getTestDb, insertTestUser, resetTestDb } from '@/shared/infrastructure/testing/database';
import { Exercise } from '../../../domain/Exercise';
import { Routine, type RoutineExerciseInput } from '../../../domain/Routine';
import { DrizzleExerciseRepository } from './DrizzleExerciseRepository';
import { DrizzleRoutineRepository } from './DrizzleRoutineRepository';

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const ana = uid(1) as UserId;
const luis = uid(2) as UserId;

function routine(id: string, userId: UserId, name: string, exercises: RoutineExerciseInput[]) {
  const r = Routine.create({ id, userId, name, exercises });
  if (!r.ok) throw new Error(r.error.message);
  return r.value;
}

describe('DrizzleRoutineRepository', () => {
  const exercises = new DrizzleExerciseRepository(getTestDb());
  const routines = new DrizzleRoutineRepository(getTestDb());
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

  it('guarda, lee en orden, reemplaza ejercicios y borra', async () => {
    const r = routine(uid(201), ana, 'Pierna', [
      { exerciseId: squat, sets: 5, reps: { min: 5, max: 5 } },
      { exerciseId: bench, sets: 3, reps: null },
    ]);
    await routines.save(r);
    const found = await routines.findById(ana, r.id);
    expect(found?.name).toBe('Pierna');
    expect(found?.exercises).toEqual([
      { exerciseId: squat, position: 0, sets: 5, reps: { min: 5, max: 5 } },
      { exerciseId: bench, position: 1, sets: 3, reps: null },
    ]);

    await routines.save(routine(r.id, ana, 'Pierna B', [{ exerciseId: bench, sets: 2, reps: { min: 8, max: 12 } }]));
    const updated = await routines.findById(ana, r.id);
    expect(updated?.name).toBe('Pierna B');
    expect(updated?.exercises).toHaveLength(1);

    expect(await routines.delete(ana, r.id)).toBe(true);
    expect(await routines.findById(ana, r.id)).toBeNull();
  });

  it('lista por nombre y aísla por usuario', async () => {
    await routines.save(routine(uid(202), ana, 'torso', [{ exerciseId: bench, sets: 3 }]));
    await routines.save(routine(uid(203), ana, 'Brazos', [{ exerciseId: bench, sets: 2 }]));
    expect((await routines.list(ana)).map((r) => r.name)).toEqual(['Brazos', 'torso']);
    expect(await routines.list(luis)).toEqual([]);
    expect(await routines.findById(luis, uid(202))).toBeNull();
    expect(await routines.delete(luis, uid(202))).toBe(false);
    // Otro usuario no puede sobrescribir una rutina ajena con el mismo id
    await expect(
      routines.save(routine(uid(202), luis, 'Robada', [{ exerciseId: bench, sets: 1 }])),
    ).rejects.toThrow();
  });

  it('al borrar un ejercicio sale de la rutina y la rutina se conserva', async () => {
    await routines.save(
      routine(uid(204), ana, 'Full', [
        { exerciseId: bench, sets: 3 },
        { exerciseId: squat, sets: 3 },
      ]),
    );
    await exercises.delete(ana, squat);
    const found = await routines.findById(ana, uid(204));
    expect(found?.exercises.map((e) => e.exerciseId)).toEqual([bench]);
  });
});
