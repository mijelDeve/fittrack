import { describe, expect, it } from 'vitest';
import type { UserId } from '@/shared/domain/UserId';
import { Routine, ROUTINE_MAX_SETS, routineExercisesFromSets } from './Routine';

const userId = 'u1' as UserId;
const base = { id: 'r1', userId, name: '  Torso   A ' };

describe('Routine', () => {
  it('crea una rutina con ejercicios en orden y normaliza el nombre', () => {
    const r = Routine.create({
      ...base,
      exercises: [
        { exerciseId: 'banca', sets: 3, reps: { min: 8, max: 12 } },
        { exerciseId: 'remo', sets: 4, reps: null },
      ],
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.name).toBe('Torso A');
    expect(r.value.exercises.map((e) => [e.exerciseId, e.position])).toEqual([
      ['banca', 0],
      ['remo', 1],
    ]);
    expect(r.value.totalSets()).toBe(7);
  });

  it.each([
    [{ ...base, name: ' ', exercises: [{ exerciseId: 'a', sets: 3 }] }, 'nombre'],
    [{ ...base, exercises: [] }, 'al menos un ejercicio'],
    [{ ...base, exercises: [{ exerciseId: 'a', sets: 0 }] }, 'series'],
    [{ ...base, exercises: [{ exerciseId: 'a', sets: ROUTINE_MAX_SETS + 1 }] }, 'series'],
    [{ ...base, exercises: [{ exerciseId: 'a', sets: 2.5 }] }, 'series'],
    [{ ...base, exercises: [{ exerciseId: 'a', sets: 3, reps: { min: 12, max: 8 } }] }, 'supera'],
    [
      { ...base, exercises: [{ exerciseId: 'a', sets: 3, reps: { min: 0, max: 8 } }] },
      'mayores que 0',
    ],
  ])('rechaza datos inválidos (%#)', (props, message) => {
    const r = Routine.create(props);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.message).toContain(message);
  });

  it('genera la plantilla de un entreno agrupando series consecutivas', () => {
    expect(
      routineExercisesFromSets([
        { exerciseId: 'banca', reps: 10 },
        { exerciseId: 'banca', reps: 8 },
        { exerciseId: 'banca', reps: 8 },
        { exerciseId: 'remo', reps: 0 },
        { exerciseId: 'banca', reps: 5 },
      ]),
    ).toEqual([
      { exerciseId: 'banca', sets: 3, reps: { min: 8, max: 10 } },
      { exerciseId: 'remo', sets: 1, reps: null },
      { exerciseId: 'banca', sets: 1, reps: { min: 5, max: 5 } },
    ]);
  });
});
