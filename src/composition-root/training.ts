import {
  CreateExercise,
  DeleteExercise,
  DeleteWorkout,
  GetExerciseHistory,
  GetWorkout,
  ListExercises,
  ListWorkouts,
  LogWorkout,
  RepeatWorkout,
  SeedDefaultExercises,
  UpdateExercise,
  UpdateWorkout,
} from '@/modules/training/application/use-cases';
import { DrizzleExerciseRepository } from '@/modules/training/infrastructure/persistence/drizzle/DrizzleExerciseRepository';
import { DrizzleWorkoutRepository } from '@/modules/training/infrastructure/persistence/drizzle/DrizzleWorkoutRepository';
import type { Infrastructure } from './infrastructure';

export function createTrainingModule({ db, ids, clock }: Infrastructure) {
  const exercises = new DrizzleExerciseRepository(db);
  const workouts = new DrizzleWorkoutRepository(db);
  return {
    listExercises: new ListExercises({ exercises, workouts }),
    createExercise: new CreateExercise({ exercises, ids }),
    updateExercise: new UpdateExercise({ exercises }),
    deleteExercise: new DeleteExercise({ exercises }),
    seedDefaultExercises: new SeedDefaultExercises({ exercises, ids }),
    logWorkout: new LogWorkout({ workouts, exercises, ids }),
    updateWorkout: new UpdateWorkout({ workouts, exercises }),
    deleteWorkout: new DeleteWorkout({ workouts }),
    repeatWorkout: new RepeatWorkout({ workouts, ids, clock }),
    getWorkout: new GetWorkout({ workouts, exercises }),
    listWorkouts: new ListWorkouts({ workouts, exercises }),
    getExerciseHistory: new GetExerciseHistory({ workouts }),
  };
}
