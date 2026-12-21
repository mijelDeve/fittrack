import type { DateOnly } from '@/shared/domain/DateOnly';
import type { UserId } from '@/shared/domain/UserId';
import type { Bucket } from '../../domain/range';
import type { BodyWeightPointDto, IntakePointDto, MacroTotalsDto } from '../dto';

export interface ExerciseSessionRow {
  date: string;
  maxWeight: number;
  e1rm: number;
  volume: number;
}

/** Consultas del dashboard. */
export interface DashboardQueries {
  intakeForDay(userId: UserId, date: DateOnly): Promise<MacroTotalsDto>;
  /** Fechas (AAAA-MM-DD) con al menos un entreno en el rango. */
  trainedDates(userId: UserId, from: DateOnly, to: DateOnly): Promise<string[]>;
  trainingTotals(
    userId: UserId,
    from: DateOnly,
    to: DateOnly,
  ): Promise<{ workouts: number; volume: number }>;
  latestBodyWeights(
    userId: UserId,
    limit: number,
  ): Promise<Array<{ date: string; weight: number }>>;
  /** Fechas con entreno o comida registrada desde `since`. */
  activityDates(userId: UserId, since: DateOnly): Promise<string[]>;
}

/** Consultas de las gráficas de progreso. */
export interface ChartQueries {
  /** Primer dato registrado (entreno, comida o peso). */
  earliestDate(userId: UserId): Promise<DateOnly | null>;
  bodyWeightSeries(
    userId: UserId,
    from: DateOnly,
    to: DateOnly,
    bucket: Bucket,
  ): Promise<BodyWeightPointDto[]>;
  /** Totales diarios (o media diaria por semana) de los días con registros. */
  intakeSeries(
    userId: UserId,
    from: DateOnly,
    to: DateOnly,
    bucket: Bucket,
  ): Promise<IntakePointDto[]>;
  /** Todas las semanas del rango, también las vacías. */
  weeklyTraining(
    userId: UserId,
    from: DateOnly,
    to: DateOnly,
  ): Promise<Array<{ week: string; workouts: number; volume: number }>>;
  setsByMuscleGroup(
    userId: UserId,
    from: DateOnly,
    to: DateOnly,
  ): Promise<Array<{ group: string; sets: number }>>;
  exercisesWithHistory(userId: UserId): Promise<Array<{ id: string; name: string }>>;
  /** Sesiones del ejercicio en orden cronológico (todo el historial). */
  exerciseSessions(userId: UserId, exerciseId: string): Promise<ExerciseSessionRow[]>;
}

/** Consultas de lectura (agregaciones en SQL) sobre los datos de los demás módulos. */
export interface ProgressQueries extends DashboardQueries, ChartQueries {}
