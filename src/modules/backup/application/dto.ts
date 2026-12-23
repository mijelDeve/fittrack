export type {
  BackupBodyWeight,
  BackupEnergyProfile,
  BackupData,
  BackupDocument,
  BackupExercise,
  BackupFood,
  BackupFoodLogEntry,
  BackupGoals,
  BackupRoutine,
  BackupRoutineExercise,
  BackupSet,
  BackupWorkout,
} from '../domain/BackupData';
export { BACKUP_FORMAT, BACKUP_VERSION } from '../domain/BackupData';

export interface ImportSummaryDto {
  exercises: number;
  workouts: number;
  routines: number;
  foods: number;
  foodLog: number;
  bodyWeight: number;
}
