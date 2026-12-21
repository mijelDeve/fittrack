import type { Meal } from '../domain/Meal';
import type { WeightUnit } from '../domain/NutritionGoals';

export { MEALS, type Meal } from '../domain/Meal';
export { WEIGHT_UNITS, type WeightUnit } from '../domain/NutritionGoals';

export const MEAL_LABELS: Record<Meal, string> = {
  desayuno: 'Desayuno',
  almuerzo: 'Almuerzo',
  cena: 'Cena',
  snack: 'Snack',
};

export interface MacrosDto {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface FoodDto {
  id: string;
  name: string;
  per100g: MacrosDto;
  servingGrams: number;
  /** Nº de veces registrado (para ordenar «los más usados primero»). */
  uses: number;
}

export interface FoodLogEntryDto {
  id: string;
  date: string;
  meal: Meal;
  foodId: string | null;
  name: string;
  grams: number | null;
  macros: MacrosDto;
}

export interface GoalsDto extends MacrosDto {
  weightUnit: WeightUnit;
}

export interface DayDto {
  date: string;
  entries: Record<Meal, FoodLogEntryDto[]>;
  mealTotals: Record<Meal, MacrosDto>;
  totals: MacrosDto;
  goals: GoalsDto;
}

export interface FoodInput {
  name: string;
  per100g: MacrosDto;
  servingGrams: number;
}
