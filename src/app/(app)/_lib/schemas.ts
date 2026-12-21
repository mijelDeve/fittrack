import { z } from 'zod';
import { MEALS } from '@/modules/nutrition';

const nonNegative = z.number().min(0, 'No puede ser negativo').max(100_000);

export const macrosSchema = z.object({
  kcal: nonNegative,
  protein: nonNegative,
  carbs: nonNegative,
  fat: nonNegative,
});
export const mealSchema = z.enum(MEALS);
export const gramsSchema = z.number().positive('Los gramos deben ser mayores que 0').max(5000);
export const foodSchema = z.object({
  name: z.string().trim().min(1, 'Escribe un nombre').max(120),
  per100g: macrosSchema,
  servingGrams: gramsSchema,
});
