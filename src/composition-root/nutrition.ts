import {
  CopyDay,
  CreateFood,
  CreateFoodAndLog,
  DeleteEntry,
  DeleteFood,
  EditEntry,
  GetDay,
  GetGoals,
  ListFoods,
  LogFood,
  QuickAddEntry,
  SeedDefaultFoods,
  SetGoals,
  UpdateFood,
} from '@/modules/nutrition/application/use-cases';
import { DrizzleFoodLogRepository } from '@/modules/nutrition/infrastructure/persistence/drizzle/DrizzleFoodLogRepository';
import { DrizzleFoodRepository } from '@/modules/nutrition/infrastructure/persistence/drizzle/DrizzleFoodRepository';
import { DrizzleNutritionGoalsRepository } from '@/modules/nutrition/infrastructure/persistence/drizzle/DrizzleNutritionGoalsRepository';
import type { Infrastructure } from './infrastructure';

export function createNutritionModule({ db, ids }: Infrastructure) {
  const foods = new DrizzleFoodRepository(db);
  const log = new DrizzleFoodLogRepository(db);
  const goals = new DrizzleNutritionGoalsRepository(db);
  return {
    listFoods: new ListFoods({ foods, log }),
    createFood: new CreateFood({ foods, ids }),
    updateFood: new UpdateFood({ foods }),
    deleteFood: new DeleteFood({ foods }),
    seedDefaultFoods: new SeedDefaultFoods({ foods, ids }),
    logFood: new LogFood({ foods, log, ids }),
    quickAddEntry: new QuickAddEntry({ log, ids }),
    createFoodAndLog: new CreateFoodAndLog({ foods, log, ids }),
    editEntry: new EditEntry({ log }),
    deleteEntry: new DeleteEntry({ log }),
    copyDay: new CopyDay({ log, ids }),
    getDay: new GetDay({ log, goals }),
    getGoals: new GetGoals({ goals }),
    setGoals: new SetGoals({ goals }),
  };
}
