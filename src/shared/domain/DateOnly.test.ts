import { describe, expect, it } from 'vitest';
import { DateOnly } from './DateOnly';

describe('DateOnly', () => {
  it('acepta fechas válidas y rechaza inexistentes', () => {
    expect(DateOnly.parse('2026-02-28').ok).toBe(true);
    expect(DateOnly.parse('2026-02-30').ok).toBe(false);
    expect(DateOnly.parse('2026-2-1').ok).toBe(false);
    expect(DateOnly.parse('hoy').ok).toBe(false);
  });

  it('suma días cruzando meses y años', () => {
    expect(DateOnly.unsafe('2026-12-31').addDays(1).value).toBe('2027-01-01');
    expect(DateOnly.unsafe('2024-03-01').addDays(-1).value).toBe('2024-02-29');
  });

  it('calcula el día de la semana empezando en lunes', () => {
    expect(DateOnly.unsafe('2026-12-21').weekday()).toBe(0); // lunes
    expect(DateOnly.unsafe('2026-12-27').weekday()).toBe(6); // domingo
    expect(DateOnly.unsafe('2026-12-24').startOfWeek().value).toBe('2026-12-21');
  });

  it('calcula diferencias en días', () => {
    expect(DateOnly.unsafe('2026-12-21').daysSince(DateOnly.unsafe('2026-12-01'))).toBe(20);
  });
});
