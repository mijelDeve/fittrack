import { z } from 'zod';
import { MEALS } from '@/modules/nutrition';

// Sin mensaje propio, zod respondería «Invalid input: expected number, received NaN»
const number = () => z.number({ error: 'Escribe un número válido' });
const nonNegative = number().min(0, 'No puede ser negativo').max(100_000);

export const macrosSchema = z.object({
  kcal: nonNegative,
  protein: nonNegative,
  carbs: nonNegative,
  fat: nonNegative,
});
export const mealSchema = z.enum(MEALS);
export const gramsSchema = number().positive('Los gramos deben ser mayores que 0').max(5000);
export const foodSchema = z.object({
  name: z.string().trim().min(1, 'Escribe un nombre').max(120),
  per100g: macrosSchema,
  servingGrams: gramsSchema,
});
