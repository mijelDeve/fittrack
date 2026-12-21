export interface MacroTotalsDto {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface GoalsSnapshot extends MacroTotalsDto {
  weightUnit: 'kg' | 'lb';
}

export interface DashboardDto {
  today: string;
  intake: MacroTotalsDto;
  goals: GoalsSnapshot;
  /** Lunes a domingo de la semana actual. */
  week: Array<{ date: string; trained: boolean; isToday: boolean; isFuture: boolean }>;
  workoutsThisWeek: number;
  weeklyVolume: number;
  lastWeight: { date: string; weight: number; delta: number | null } | null;
  streak: number;
}
