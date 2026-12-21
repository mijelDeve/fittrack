import type { GoalsReader } from '@/modules/progress/application/ports/GoalsReader';
import {
  GetBodyWeightStats,
  GetDashboard,
  GetExerciseProgress,
  GetNutritionStats,
  GetTrainingStats,
} from '@/modules/progress/application/use-cases';
import { SqlProgressQueries } from '@/modules/progress/infrastructure/SqlProgressQueries';
import type { Infrastructure } from './infrastructure';
import type { createNutritionModule } from './nutrition';

export function createProgressModule(
  infra: Infrastructure,
  nutrition: ReturnType<typeof createNutritionModule>,
) {
  const queries = new SqlProgressQueries(infra.db);
  // Adaptador: progress lee los objetivos a través del caso de uso de nutrición
  const goals: GoalsReader = { getGoals: (userId) => nutrition.getGoals.execute(userId) };
  return {
    getDashboard: new GetDashboard({ queries, goals, clock: infra.clock }),
    getBodyWeightStats: new GetBodyWeightStats({ queries, goals, clock: infra.clock }),
    getNutritionStats: new GetNutritionStats({ queries, goals, clock: infra.clock }),
    getTrainingStats: new GetTrainingStats({ queries, goals, clock: infra.clock }),
    getExerciseProgress: new GetExerciseProgress({ queries, goals, clock: infra.clock }),
  };
}
