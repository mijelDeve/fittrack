import {
  CreateExercise,
  CreateRoutine,
  CreateRoutineFromWorkout,
  DeleteRoutine,
  GetRoutine,
  ListRoutines,
  UpdateRoutine,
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
import { DrizzleRoutineRepository } from '@/modules/training/infrastructure/persistence/drizzle/DrizzleRoutineRepository';
import { DrizzleWorkoutRepository } from '@/modules/training/infrastructure/persistence/drizzle/DrizzleWorkoutRepository';
import type { Infrastructure } from './infrastructure';

export function createTrainingModule({ db, ids, clock }: Infrastructure) {
  const exercises = new DrizzleExerciseRepository(db);
  const workouts = new DrizzleWorkoutRepository(db);
  const routines = new DrizzleRoutineRepository(db);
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
    listRoutines: new ListRoutines({ routines, exercises }),
    getRoutine: new GetRoutine({ routines, exercises }),
    createRoutine: new CreateRoutine({ routines, exercises, ids }),
    updateRoutine: new UpdateRoutine({ routines, exercises }),
    deleteRoutine: new DeleteRoutine({ routines }),
    createRoutineFromWorkout: new CreateRoutineFromWorkout({ routines, workouts, ids }),
  };
}
