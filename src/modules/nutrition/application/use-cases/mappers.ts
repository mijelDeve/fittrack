import type { Food } from '../../domain/Food';
import type { FoodLogEntry } from '../../domain/FoodLogEntry';
import type { NutritionGoals } from '../../domain/NutritionGoals';
import type { FoodDto, FoodLogEntryDto, GoalsDto } from '../dto';

export const toFoodDto = (f: Food, uses = 0): FoodDto => ({
  id: f.id,
  name: f.name,
  per100g: f.per100g.toJSON(),
  servingGrams: f.servingGrams,
  uses,
});

export const toEntryDto = (e: FoodLogEntry): FoodLogEntryDto => ({
  id: e.id,
  date: e.date.value,
  meal: e.meal,
  foodId: e.foodId,
  name: e.name,
  grams: e.grams,
  macros: e.macros.toJSON(),
});

export const toGoalsDto = (g: NutritionGoals): GoalsDto => ({ ...g.props });
