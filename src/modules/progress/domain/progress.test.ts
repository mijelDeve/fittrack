import { describe, expect, it } from 'vitest';
import { DateOnly } from '@/shared/domain/DateOnly';
import { resolveRange } from './range';
import { markSessionRecords } from './records';

const today = DateOnly.unsafe('2026-12-21');

describe('rangos', () => {
  it('1M y 3M son diarios; 6M, 1A y Todo largo son semanales', () => {
    expect(resolveRange('1M', today, null)).toMatchObject({ bucket: 'day' });
    expect(resolveRange('1M', today, null).from.value).toBe('2026-11-22');
    expect(resolveRange('3M', today, null).bucket).toBe('day');
    expect(resolveRange('6M', today, null).bucket).toBe('week');
    expect(resolveRange('1A', today, null).from.value).toBe('2025-12-22');
  });
  it('Todo empieza en el primer dato, con un mínimo de 30 días', () => {
    expect(resolveRange('TODO', today, DateOnly.unsafe('2024-01-01'))).toMatchObject({
      bucket: 'week',
    });
    expect(resolveRange('TODO', today, DateOnly.unsafe('2026-12-15')).from.value).toBe(
      '2026-11-22',
    );
    expect(resolveRange('TODO', today, null).bucket).toBe('day');
  });
});

describe('PRs por sesión', () => {
  it('marca las sesiones que superan el mejor peso o 1RM previo', () => {
    const marks = markSessionRecords([
      { maxWeight: 100, e1rm: 116 },
      { maxWeight: 100, e1rm: 110 },
      { maxWeight: 95, e1rm: 120 },
      { maxWeight: 105, e1rm: 118 },
    ]);
    expect(marks.map((m) => m.pr)).toEqual([false, false, true, true]);
  });
});
