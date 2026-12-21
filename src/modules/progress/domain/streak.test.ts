import { describe, expect, it } from 'vitest';
import { DateOnly } from '@/shared/domain/DateOnly';
import { computeStreak } from './streak';

const today = DateOnly.unsafe('2026-12-21');

describe('racha', () => {
  it('cuenta días consecutivos hasta hoy', () => {
    expect(
      computeStreak(new Set(['2026-12-21', '2026-12-20', '2026-12-19', '2026-12-17']), today),
    ).toBe(3);
  });
  it('si hoy no hay actividad, sigue contando desde ayer', () => {
    expect(computeStreak(new Set(['2026-12-20', '2026-12-19']), today)).toBe(2);
  });
  it('se rompe con un día sin actividad', () => {
    expect(computeStreak(new Set(['2026-12-19']), today)).toBe(0);
    expect(computeStreak(new Set(), today)).toBe(0);
  });
});
