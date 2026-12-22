import { beforeEach, describe, expect, it } from 'vitest';
import type { UserId } from '@/shared/domain/UserId';
import { SequentialIdGenerator } from '@/shared/infrastructure/testing/SequentialIdGenerator';
import { InMemoryExerciseRepository } from '../../infrastructure/persistence/in-memory/InMemoryExerciseRepository';
import { InMemoryRoutineRepository } from '../../infrastructure/persistence/in-memory/InMemoryRoutineRepository';
import { InMemoryWorkoutRepository } from '../../infrastructure/persistence/in-memory/InMemoryWorkoutRepository';
import {
  CreateExercise,
  CreateRoutine,
  CreateRoutineFromWorkout,
  DeleteExercise,
  DeleteRoutine,
  GetRoutine,
  ListRoutines,
  LogWorkout,
  UpdateRoutine,
} from '.';

const ana = 'user-ana' as UserId;
const luis = 'user-luis' as UserId;

function setup() {
  const exercises = new InMemoryExerciseRepository();
  const workouts = new InMemoryWorkoutRepository();
  const routines = new InMemoryRoutineRepository();
  exercises.onDelete = (id) => {
    workouts.removeExercise(id);
    routines.removeExercise(id);
  };
  const ids = new SequentialIdGenerator();
  return {
    createExercise: new CreateExercise({ exercises, ids }),
    deleteExercise: new DeleteExercise({ exercises }),
    log: new LogWorkout({ workouts, exercises, ids }),
    create: new CreateRoutine({ routines, exercises, ids }),
    update: new UpdateRoutine({ routines, exercises }),
    remove: new DeleteRoutine({ routines }),
    get: new GetRoutine({ routines, exercises }),
    list: new ListRoutines({ routines, exercises }),
    fromWorkout: new CreateRoutineFromWorkout({ routines, workouts, ids }),
  };
}

describe('casos de uso de rutinas', () => {
  let s: ReturnType<typeof setup>;
  let banca: string;
  let remo: string;

  beforeEach(async () => {
    s = setup();
    const a = await s.createExercise.execute(ana, { name: 'Press de banca', muscleGroup: 'chest' });
    const b = await s.createExercise.execute(ana, { name: 'Remo', muscleGroup: 'back' });
    if (!a.ok || !b.ok) throw new Error('setup');
    banca = a.value.id;
    remo = b.value.id;
  });

  it('crea, consulta, lista, edita y elimina una rutina', async () => {
    const created = await s.create.execute(ana, {
      name: 'Torso A',
      exercises: [
        { exerciseId: banca, sets: 3, reps: { min: 8, max: 12 } },
        { exerciseId: remo, sets: 4 },
      ],
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const id = created.value.id;

    const got = await s.get.execute(ana, id);
    expect(got.ok && got.value.exercises.map((e) => [e.name, e.sets, e.reps])).toEqual([
      ['Press de banca', 3, { min: 8, max: 12 }],
      ['Remo', 4, null],
    ]);

    expect(await s.list.execute(ana)).toEqual([
      { id, name: 'Torso A', exerciseNames: ['Press de banca', 'Remo'], setCount: 7 },
    ]);

    const updated = await s.update.execute(ana, id, {
      name: 'Torso B',
      exercises: [{ exerciseId: remo, sets: 5, reps: { min: 10, max: 10 } }],
    });
    expect(updated.ok).toBe(true);
    expect((await s.list.execute(ana))[0]).toMatchObject({ name: 'Torso B', setCount: 5 });

    expect((await s.remove.execute(ana, id)).ok).toBe(true);
    expect(await s.list.execute(ana)).toEqual([]);
  });

  it('no permite usar ejercicios ni rutinas de otro usuario', async () => {
    const foreign = await s.create.execute(luis, {
      name: 'Ajena',
      exercises: [{ exerciseId: banca, sets: 3 }],
    });
    expect(foreign.ok).toBe(false);

    const mine = await s.create.execute(ana, {
      name: 'Mía',
      exercises: [{ exerciseId: banca, sets: 3 }],
    });
    if (!mine.ok) throw new Error('setup');
    expect((await s.get.execute(luis, mine.value.id)).ok).toBe(false);
    expect(
      (
        await s.update.execute(luis, mine.value.id, {
          name: 'X',
          exercises: [{ exerciseId: banca, sets: 1 }],
        })
      ).ok,
    ).toBe(false);
    expect((await s.remove.execute(luis, mine.value.id)).ok).toBe(false);
    expect(await s.list.execute(luis)).toEqual([]);
  });

  it('al eliminar un ejercicio sale de la rutina y la rutina se conserva', async () => {
    const r = await s.create.execute(ana, {
      name: 'Torso',
      exercises: [
        { exerciseId: banca, sets: 3 },
        { exerciseId: remo, sets: 3 },
      ],
    });
    if (!r.ok) throw new Error('setup');
    await s.deleteExercise.execute(ana, remo);
    const got = await s.get.execute(ana, r.value.id);
    expect(got.ok && got.value.exercises.map((e) => e.name)).toEqual(['Press de banca']);
  });

  it('guarda un entreno como rutina', async () => {
    const w = await s.log.execute(ana, {
      date: '2026-12-20',
      name: 'Empuje',
      exercises: [
        {
          exerciseId: banca,
          sets: [
            { reps: 10, weight: 60 },
            { reps: 8, weight: 70 },
          ],
        },
        { exerciseId: remo, sets: [{ reps: 12, weight: 50 }] },
      ],
    });
    if (!w.ok) throw new Error('setup');
    const r = await s.fromWorkout.execute(ana, w.value.id);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const got = await s.get.execute(ana, r.value.id);
    expect(got.ok && got.value).toMatchObject({
      name: 'Empuje',
      exercises: [
        { name: 'Press de banca', sets: 2, reps: { min: 8, max: 10 } },
        { name: 'Remo', sets: 1, reps: { min: 12, max: 12 } },
      ],
    });
    expect((await s.fromWorkout.execute(luis, w.value.id)).ok).toBe(false);
  });
});
