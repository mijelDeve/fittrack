import { describe, expect, it } from 'vitest';
import type { UserId } from '@/shared/domain/UserId';
import { FixedClock } from '@/shared/infrastructure/testing/FixedClock';
import type { DashboardQueries } from '../ports/ProgressQueries';
import { GetDashboard } from './GetDashboard';

const user = 'u' as UserId;

describe('GetDashboard', () => {
  it('arma la semana (lunes a domingo), el último peso con su diferencia y la racha', async () => {
    const queries: DashboardQueries = {
      intakeForDay: async () => ({ kcal: 1200, protein: 90, carbs: 120, fat: 40 }),
      trainedDates: async (_u, from, to) => {
        expect([from.value, to.value]).toEqual(['2026-12-21', '2026-12-27']);
        return ['2026-12-21'];
      },
      trainingTotals: async () => ({ workouts: 1, volume: 5400 }),
      latestBodyWeights: async () => [
        { date: '2026-12-21', weight: 80.2 },
        { date: '2026-12-19', weight: 80.9 },
      ],
      activityDates: async () => ['2026-12-21', '2026-12-20'],
    };
    const goals = {
      getGoals: async () => ({
        kcal: 2200,
        protein: 150,
        carbs: 250,
        fat: 70,
        weightUnit: 'kg' as const,
      }),
    };
    const clock = new FixedClock(new Date('2026-12-23T15:00:00Z'), '2026-12-23');
    // El miércoles 23: la semana sigue empezando el lunes 21
    const queriesForWednesday: DashboardQueries = {
      ...queries,
      activityDates: async () => ['2026-12-23', '2026-12-22'],
    };
    const d = await new GetDashboard({ queries: queriesForWednesday, goals, clock }).execute(user);
    expect(d.week.map((w) => w.date)).toEqual([
      '2026-12-21',
      '2026-12-22',
      '2026-12-23',
      '2026-12-24',
      '2026-12-25',
      '2026-12-26',
      '2026-12-27',
    ]);
    expect(d.week[0]?.trained).toBe(true);
    expect(d.week[2]).toMatchObject({ isToday: true, isFuture: false });
    expect(d.week[3]?.isFuture).toBe(true);
    expect(d.lastWeight).toEqual({ date: '2026-12-21', weight: 80.2, delta: -0.7 });
    expect(d.streak).toBe(2);
    expect(d.weeklyVolume).toBe(5400);
  });
});
