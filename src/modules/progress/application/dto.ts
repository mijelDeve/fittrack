export type { RangeKey, Bucket } from '../domain/range';
export { RANGE_KEYS } from '../domain/range';
import type { Bucket, RangeKey } from '../domain/range';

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

export interface RangeDto {
  key: RangeKey;
  from: string;
  to: string;
  /** 'week': cada punto es una semana (fecha = lunes). */
  bucket: Bucket;
}

export interface BodyWeightPointDto {
  date: string;
  weight: number;
  /** Media móvil de 7 días (solo en vista diaria). */
  avg7: number | null;
}

export interface BodyWeightStatsDto {
  range: RangeDto;
  unit: 'kg' | 'lb';
  points: BodyWeightPointDto[];
  latest: number | null;
  change: number | null;
}

export interface IntakePointDto extends MacroTotalsDto {
  date: string;
}

export interface NutritionStatsDto {
  range: RangeDto;
  goals: GoalsSnapshot;
  days: IntakePointDto[];
  /** Media por día registrado. */
  average: MacroTotalsDto | null;
  /** Reparto medio de kcal por macro, en % (4/4/9). */
  split: { protein: number; carbs: number; fat: number } | null;
}

export interface TrainingStatsDto {
  range: RangeDto;
  unit: 'kg' | 'lb';
  weeks: Array<{ week: string; workouts: number; volume: number }>;
  totalWorkouts: number;
  averagePerWeek: number;
  totalVolume: number;
  muscleGroups: Array<{ group: string; sets: number }>;
}

export interface ExerciseSessionDto {
  date: string;
  maxWeight: number;
  e1rm: number;
  volume: number;
  pr: boolean;
}

export interface ExerciseProgressDto {
  unit: 'kg' | 'lb';
  exercises: Array<{ id: string; name: string }>;
  selected: {
    id: string;
    name: string;
    sessions: ExerciseSessionDto[];
    bestWeight: number;
    bestE1rm: number;
  } | null;
}
