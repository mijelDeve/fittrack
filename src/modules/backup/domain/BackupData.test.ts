import { describe, expect, it } from 'vitest';
import { remapIds, validateBackup, type BackupData } from './BackupData';

const base = (): BackupData => ({
  goals: null,
  exercises: [
    { id: 'e1', name: 'Banca', muscleGroup: 'chest' },
    { id: 'e2', name: 'Remo', muscleGroup: 'back' },
  ],
  workouts: [
    {
      id: 'w1',
      date: '2026-12-01',
      name: null,
      notes: null,
      sets: [{ exerciseId: 'e1', reps: 5, weight: 100, rpe: null }],
    },
  ],
  routines: [
    {
      id: 'r1',
      name: 'Torso',
      notes: null,
      exercises: [
        { exerciseId: 'e1', sets: 3, repsMin: 8, repsMax: 12 },
        { exerciseId: 'e2', sets: 3, repsMin: null, repsMax: null },
      ],
    },
  ],
  foods: [
    { id: 'f1', name: 'Arroz', kcal: 130, protein: 2.7, carbs: 28, fat: 0.3, servingGrams: 150 },
  ],
  foodLog: [
    {
      date: '2026-12-01',
      meal: 'almuerzo',
      foodId: 'f1',
      name: 'Arroz',
      grams: 150,
      kcal: 195,
      protein: 4,
      carbs: 42,
      fat: 0.5,
    },
    {
      date: '2026-12-01',
      meal: 'snack',
      foodId: null,
      name: 'Rápida',
      grams: null,
      kcal: 200,
      protein: 0,
      carbs: 0,
      fat: 0,
    },
  ],
  bodyWeight: [{ date: '2026-12-01', weight: 80 }],
});

describe('validateBackup', () => {
  it('acepta un respaldo coherente', () => {
    expect(validateBackup(base()).ok).toBe(true);
  });
  it.each([
    [
      'ejercicio inexistente',
      (d: BackupData) =>
        d.workouts[0]!.sets.push({ exerciseId: 'nope', reps: 1, weight: 1, rpe: null }),
    ],
    ['alimento inexistente', (d: BackupData) => (d.foodLog[0]!.foodId = 'nope')],
    [
      'nombre de ejercicio duplicado',
      (d: BackupData) => d.exercises.push({ id: 'e3', name: '  banca ', muscleGroup: 'chest' }),
    ],
    [
      'peso duplicado en una fecha',
      (d: BackupData) => d.bodyWeight.push({ date: '2026-12-01', weight: 81 }),
    ],
    ['entreno sin series', (d: BackupData) => (d.workouts[0]!.sets = [])],
    [
      'rutina con ejercicio inexistente',
      (d: BackupData) =>
        d.routines[0]!.exercises.push({
          exerciseId: 'nope',
          sets: 1,
          repsMin: null,
          repsMax: null,
        }),
    ],
    ['rutina con rango invertido', (d: BackupData) => (d.routines[0]!.exercises[0]!.repsMin = 20)],
    [
      'rutina con rango incompleto',
      (d: BackupData) => (d.routines[0]!.exercises[0]!.repsMax = null),
    ],
  ])('rechaza %s', (_name, mutate) => {
    const data = base();
    mutate(data);
    const result = validateBackup(data);
    expect(result.ok).toBe(false);
  });
});

describe('remapIds', () => {
  it('genera ids nuevos y mantiene las referencias', () => {
    let n = 0;
    const out = remapIds(base(), () => `new-${++n}`);
    const ids = [
      ...out.exercises.map((e) => e.id),
      ...out.foods.map((f) => f.id),
      ...out.workouts.map((w) => w.id),
      ...out.routines.map((r) => r.id),
    ];
    expect(ids.every((id) => id.startsWith('new-'))).toBe(true);
    const banca = out.exercises.find((e) => e.name === 'Banca')!;
    expect(out.workouts[0]!.sets[0]!.exerciseId).toBe(banca.id);
    expect(out.routines[0]!.exercises[0]!.exerciseId).toBe(banca.id);
    expect(out.foodLog[0]!.foodId).toBe(out.foods[0]!.id);
    expect(out.foodLog[1]!.foodId).toBeNull();
  });
});
