import { beforeEach, describe, expect, it } from 'vitest';
import type { UserId } from '@/shared/domain/UserId';
import { FixedClock } from '@/shared/infrastructure/testing/FixedClock';
import { SequentialIdGenerator } from '@/shared/infrastructure/testing/SequentialIdGenerator';
import { InMemoryExerciseRepository } from '../../infrastructure/persistence/in-memory/InMemoryExerciseRepository';
import { InMemoryWorkoutRepository } from '../../infrastructure/persistence/in-memory/InMemoryWorkoutRepository';
import {
  CreateExercise,
  DeleteExercise,
  DeleteWorkout,
  GetExerciseHistory,
  GetWorkout,
  ListExercises,
  ListWorkouts,
  LogWorkout,
  RepeatWorkout,
  SeedDefaultExercises,
  UpdateExercise,
  UpdateWorkout,
} from '.';

const ana = 'user-ana' as UserId;
const luis = 'user-luis' as UserId;

function setup() {
  const exercises = new InMemoryExerciseRepository();
  const workouts = new InMemoryWorkoutRepository();
  exercises.onDelete = (id) => workouts.removeExercise(id);
  const ids = new SequentialIdGenerator();
  const clock = new FixedClock(new Date('2026-12-21T12:00:00Z'), '2026-12-21');
  return {
    exercises,
    workouts,
    seed: new SeedDefaultExercises({ exercises, ids }),
    list: new ListExercises({ exercises, workouts }),
    create: new CreateExercise({ exercises, ids }),
    update: new UpdateExercise({ exercises }),
    remove: new DeleteExercise({ exercises }),
    log: new LogWorkout({ workouts, exercises, ids }),
    updateWorkout: new UpdateWorkout({ workouts, exercises }),
    deleteWorkout: new DeleteWorkout({ workouts }),
    repeat: new RepeatWorkout({ workouts, ids, clock }),
    get: new GetWorkout({ workouts, exercises }),
    listWorkouts: new ListWorkouts({ workouts, exercises }),
    history: new GetExerciseHistory({ workouts }),
  };
}

async function exerciseId(s: ReturnType<typeof setup>, user: UserId, name: string) {
  const r = await s.create.execute(user, { name, muscleGroup: 'chest' });
  if (!r.ok) throw new Error(r.error.message);
  return r.value.id;
}

describe('casos de uso de entrenamiento', () => {
  let s: ReturnType<typeof setup>;
  beforeEach(() => {
    s = setup();
  });

  it('carga los ejercicios por defecto', async () => {
    await s.seed.execute(ana);
    const list = await s.list.execute(ana);
    expect(list.length).toBeGreaterThanOrEqual(25);
    expect(list.some((e) => e.name === 'Press de banca')).toBe(true);
  });

  it('no permite nombres de ejercicio duplicados (sin distinguir mayúsculas)', async () => {
    await exerciseId(s, ana, 'Press de banca');
    const dup = await s.create.execute(ana, { name: 'PRESS DE BANCA', muscleGroup: 'chest' });
    expect(dup.ok).toBe(false);
    if (!dup.ok) expect(dup.error.code).toBe('CONFLICT');
    // Otro usuario sí puede usar el mismo nombre
    expect(
      (await s.create.execute(luis, { name: 'Press de banca', muscleGroup: 'chest' })).ok,
    ).toBe(true);
  });

  it('renombra y cambia el grupo muscular', async () => {
    const a = await exerciseId(s, ana, 'Remo');
    await exerciseId(s, ana, 'Curl');
    expect((await s.update.execute(ana, a, { name: 'curl' })).ok).toBe(false);
    expect(
      (await s.update.execute(ana, a, { name: 'Remo con barra', muscleGroup: 'back' })).ok,
    ).toBe(true);
    const list = await s.list.execute(ana);
    expect(list.find((e) => e.id === a)).toMatchObject({
      name: 'Remo con barra',
      muscleGroup: 'back',
    });
  });

  it('registra un entreno con 2 ejercicios y 3 series y lo recupera agrupado', async () => {
    const bench = await exerciseId(s, ana, 'Banca');
    const row = await exerciseId(s, ana, 'Remo');
    const r = await s.log.execute(ana, {
      date: '2026-12-20',
      name: 'Torso',
      exercises: [
        {
          exerciseId: bench,
          sets: [
            { reps: 8, weight: 80 },
            { reps: 8, weight: 80, rpe: 8 },
          ],
        },
        { exerciseId: row, sets: [{ reps: 10, weight: 60 }] },
      ],
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const w = await s.get.execute(ana, r.value.id);
    expect(w.ok && w.value.exercises.map((e) => [e.name, e.sets.length])).toEqual([
      ['Banca', 2],
      ['Remo', 1],
    ]);
    expect(w.ok && w.value.volume).toBe(1880);
    const page = await s.listWorkouts.execute(ana, { limit: 10, offset: 0 });
    expect(page.items[0]).toMatchObject({
      setCount: 3,
      volume: 1880,
      exerciseNames: ['Banca', 'Remo'],
    });
  });

  it('no deja usar ejercicios de otro usuario', async () => {
    const foreign = await exerciseId(s, luis, 'Banca');
    const r = await s.log.execute(ana, {
      date: '2026-12-20',
      exercises: [{ exerciseId: foreign, sets: [{ reps: 1, weight: 1 }] }],
    });
    expect(r.ok).toBe(false);
  });

  it('un usuario no puede leer, editar ni borrar entrenos de otro', async () => {
    const bench = await exerciseId(s, ana, 'Banca');
    const r = await s.log.execute(ana, {
      date: '2026-12-20',
      exercises: [{ exerciseId: bench, sets: [{ reps: 5, weight: 100 }] }],
    });
    if (!r.ok) throw new Error();
    expect((await s.get.execute(luis, r.value.id)).ok).toBe(false);
    expect((await s.deleteWorkout.execute(luis, r.value.id)).ok).toBe(false);
    expect(
      (await s.updateWorkout.execute(luis, r.value.id, { date: '2026-12-20', exercises: [] })).ok,
    ).toBe(false);
    expect((await s.repeat.execute(luis, r.value.id)).ok).toBe(false);
    expect((await s.listWorkouts.execute(luis, { limit: 10, offset: 0 })).items).toHaveLength(0);
  });

  it('repite un entreno con la fecha de hoy', async () => {
    const bench = await exerciseId(s, ana, 'Banca');
    const r = await s.log.execute(ana, {
      date: '2026-12-01',
      name: 'Empuje',
      notes: 'buen día',
      exercises: [
        {
          exerciseId: bench,
          sets: [
            { reps: 5, weight: 100 },
            { reps: 5, weight: 100 },
          ],
        },
      ],
    });
    if (!r.ok) throw new Error();
    const copy = await s.repeat.execute(ana, r.value.id);
    if (!copy.ok) throw new Error();
    const w = await s.get.execute(ana, copy.value.id);
    expect(w.ok && w.value).toMatchObject({ date: '2026-12-21', name: 'Empuje', notes: null });
    expect(w.ok && w.value.exercises[0]?.sets).toHaveLength(2);
  });

  it('da la última vez y los récords excluyendo el entreno actual', async () => {
    const bench = await exerciseId(s, ana, 'Banca');
    const first = await s.log.execute(ana, {
      date: '2026-12-10',
      exercises: [{ exerciseId: bench, sets: [{ reps: 5, weight: 100 }] }],
    });
    const second = await s.log.execute(ana, {
      date: '2026-12-12',
      exercises: [
        {
          exerciseId: bench,
          sets: [
            { reps: 8, weight: 80 },
            { reps: 8, weight: 80 },
            { reps: 8, weight: 80 },
          ],
        },
      ],
    });
    if (!first.ok || !second.ok) throw new Error();
    const h = await s.history.execute(ana, [bench]);
    expect(h[bench]?.last).toMatchObject({ date: '2026-12-12' });
    expect(h[bench]?.last?.sets).toHaveLength(3);
    expect(h[bench]?.record).toEqual({ maxWeight: 100, maxE1rm: 116.67 });
    const excluding = await s.history.execute(ana, [bench], second.value.id);
    expect(excluding[bench]?.last?.date).toBe('2026-12-10');
    expect(await s.history.execute(luis, [bench])).toEqual({
      [bench]: { last: null, record: null },
    });
  });

  it('ordena ejercicios por uso reciente y borra con su historial', async () => {
    const a = await exerciseId(s, ana, 'Aaa');
    const z = await exerciseId(s, ana, 'Zzz');
    await s.log.execute(ana, {
      date: '2026-12-20',
      exercises: [{ exerciseId: z, sets: [{ reps: 1, weight: 1 }] }],
    });
    const list = await s.list.execute(ana);
    expect(list.map((e) => e.id)).toEqual([z, a]);
    expect(list[0]).toMatchObject({ lastUsed: '2026-12-20', setCount: 1 });
    expect((await s.remove.execute(luis, z)).ok).toBe(false);
    expect((await s.remove.execute(ana, z)).ok).toBe(true);
    expect((await s.list.execute(ana)).map((e) => e.id)).toEqual([a]);
  });
});
