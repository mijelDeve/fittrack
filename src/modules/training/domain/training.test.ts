import { describe, expect, it } from 'vitest';
import { DateOnly } from '@/shared/domain/DateOnly';
import type { UserId } from '@/shared/domain/UserId';
import { estimatedOneRepMax, totalVolume } from './calculations';
import { Exercise, exerciseNameKey } from './Exercise';
import { createReps, createRpe, createWeight } from './measures';
import { breaksRecord, computeRecord, markRecordBreaks } from './PersonalRecords';
import { Workout } from './Workout';

const userId = 'u1' as UserId;
const date = DateOnly.unsafe('2026-12-21');

describe('cálculos de entrenamiento', () => {
  it('volumen = Σ reps × peso', () => {
    expect(
      totalVolume([
        { reps: 8, weight: 80 },
        { reps: 6, weight: 82.5 },
        { reps: 0, weight: 100 },
      ]),
    ).toBe(1135);
  });

  it('1RM estimado de Epley solo con reps > 0', () => {
    expect(estimatedOneRepMax({ reps: 10, weight: 60 })).toBe(80);
    expect(estimatedOneRepMax({ reps: 1, weight: 100 })).toBe(103.33);
    expect(estimatedOneRepMax({ reps: 0, weight: 100 })).toBeNull();
  });

  it('récord personal: máximo peso y máximo 1RM', () => {
    expect(
      computeRecord([
        { reps: 5, weight: 100 },
        { reps: 12, weight: 80 },
        { reps: 0, weight: 200 },
      ]),
    ).toEqual({
      maxWeight: 100,
      maxE1rm: 116.67,
    });
  });

  it('detecta cuándo una serie bate un PR', () => {
    const prev = { maxWeight: 100, maxE1rm: 116.67 };
    expect(breaksRecord({ reps: 1, weight: 102.5 }, prev)).toEqual({ weight: true, e1rm: false });
    expect(breaksRecord({ reps: 8, weight: 95 }, prev)).toEqual({ weight: false, e1rm: true });
    expect(breaksRecord({ reps: 5, weight: 90 }, prev)).toEqual({ weight: false, e1rm: false });
    // Sin historial previo no hay PR
    expect(breaksRecord({ reps: 5, weight: 90 }, null)).toEqual({ weight: false, e1rm: false });
  });

  it('marca PRs acumulados en orden cronológico', () => {
    const marks = markRecordBreaks(
      [
        { reps: 5, weight: 100 },
        { reps: 5, weight: 105 },
        { reps: 5, weight: 102 },
      ],
      { maxWeight: 100, maxE1rm: 116.67 },
    );
    expect(marks.map((m) => m.weight)).toEqual([false, true, false]);
  });
});

describe('invariantes', () => {
  it('rechaza reps negativas o decimales, peso negativo y RPE > 10', () => {
    expect(createReps(-1).ok).toBe(false);
    expect(createReps(2.5).ok).toBe(false);
    expect(createReps(0).ok).toBe(true);
    expect(createWeight(-0.5).ok).toBe(false);
    expect(createRpe(10.5).ok).toBe(false);
    expect(createRpe(-1).ok).toBe(false);
    expect(createRpe(null)).toEqual({ ok: true, value: null });
  });

  it('un entreno necesita al menos una serie válida', () => {
    expect(Workout.create({ id: 'w', userId, date, sets: [] }).ok).toBe(false);
    const bad = Workout.create({
      id: 'w',
      userId,
      date,
      sets: [{ exerciseId: 'e', reps: 5, weight: 50, rpe: 11 }],
    });
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.error.message).toContain('Serie 1');
  });

  it('asigna posiciones y calcula volumen y ejercicios en orden', () => {
    const w = Workout.create({
      id: 'w',
      userId,
      date,
      name: '  Pierna  ',
      sets: [
        { exerciseId: 'b', reps: 5, weight: 100 },
        { exerciseId: 'a', reps: 10, weight: 20 },
        { exerciseId: 'b', reps: 5, weight: 100 },
      ],
    });
    expect(w.ok).toBe(true);
    if (!w.ok) return;
    expect(w.value.name).toBe('Pierna');
    expect(w.value.sets.map((s) => s.position)).toEqual([0, 1, 2]);
    expect(w.value.exerciseIds()).toEqual(['b', 'a']);
    expect(w.value.volume()).toBe(1200);
  });

  it('el nombre del ejercicio se normaliza para la unicidad', () => {
    expect(exerciseNameKey('  Press   de BANCA ')).toBe('press de banca');
    expect(Exercise.create({ id: 'e', userId, name: '   ', muscleGroup: 'chest' }).ok).toBe(false);
    expect(Exercise.create({ id: 'e', userId, name: 'Remo', muscleGroup: 'brazos' }).ok).toBe(
      false,
    );
  });
});
