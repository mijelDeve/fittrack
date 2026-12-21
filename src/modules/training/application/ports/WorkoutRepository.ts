import type { DateOnly } from '@/shared/domain/DateOnly';
import type { UserId } from '@/shared/domain/UserId';
import type { PersonalRecord } from '../../domain/PersonalRecords';
import type { Workout, WorkoutSet } from '../../domain/Workout';

export interface WorkoutSummary {
  id: string;
  date: DateOnly;
  name: string | null;
  exerciseIds: string[];
  setCount: number;
  volume: number;
}

export interface LastPerformance {
  workoutId: string;
  date: DateOnly;
  sets: WorkoutSet[];
}

export interface ExerciseUsage {
  lastUsed: DateOnly;
  setCount: number;
}

export interface WorkoutRepository {
  save(workout: Workout): Promise<void>;
  findById(userId: UserId, id: string): Promise<Workout | null>;
  delete(userId: UserId, id: string): Promise<boolean>;
  /** Entrenos más recientes primero. */
  listSummaries(userId: UserId, page: { limit: number; offset: number }): Promise<WorkoutSummary[]>;
  /** Última sesión de cada ejercicio (opcionalmente excluyendo un entreno). */
  lastPerformances(
    userId: UserId,
    exerciseIds: readonly string[],
    excludeWorkoutId?: string,
  ): Promise<Map<string, LastPerformance>>;
  /** Récords por ejercicio (opcionalmente excluyendo un entreno). */
  personalRecords(
    userId: UserId,
    exerciseIds: readonly string[],
    excludeWorkoutId?: string,
  ): Promise<Map<string, PersonalRecord>>;
  exerciseUsage(userId: UserId): Promise<Map<string, ExerciseUsage>>;
}
