import type { Clock } from '@/shared/application/ports/Clock';
import { round } from '@/shared/domain/numbers';
import type { UserId } from '@/shared/domain/UserId';
import { computeStreak } from '../../domain/streak';
import type { DashboardDto } from '../dto';
import type { GoalsReader } from '../ports/GoalsReader';
import type { DashboardQueries } from '../ports/ProgressQueries';

export class GetDashboard {
  constructor(
    private readonly deps: { queries: DashboardQueries; goals: GoalsReader; clock: Clock },
  ) {}

  async execute(userId: UserId): Promise<DashboardDto> {
    const { queries } = this.deps;
    const today = this.deps.clock.today();
    const monday = today.startOfWeek();
    const sunday = monday.addDays(6);

    const [intake, goals, trained, totals, weights, activity] = await Promise.all([
      queries.intakeForDay(userId, today),
      this.deps.goals.getGoals(userId),
      queries.trainedDates(userId, monday, sunday),
      queries.trainingTotals(userId, monday, sunday),
      queries.latestBodyWeights(userId, 2),
      queries.activityDates(userId, today.addDays(-400)),
    ]);

    const trainedSet = new Set(trained);
    const [last, previous] = weights;
    return {
      today: today.value,
      intake,
      goals,
      week: Array.from({ length: 7 }, (_, i) => {
        const d = monday.addDays(i);
        return {
          date: d.value,
          trained: trainedSet.has(d.value),
          isToday: d.equals(today),
          isFuture: d.isAfter(today),
        };
      }),
      workoutsThisWeek: totals.workouts,
      weeklyVolume: totals.volume,
      lastWeight: last
        ? {
            date: last.date,
            weight: last.weight,
            delta: previous ? round(last.weight - previous.weight, 2) : null,
          }
        : null,
      streak: computeStreak(new Set(activity), today),
    };
  }
}
