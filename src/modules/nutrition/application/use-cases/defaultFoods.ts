import type { MacrosProps } from '../../domain/Macros';

const f = (
  name: string,
  kcal: number,
  protein: number,
  carbs: number,
  fat: number,
  servingGrams: number,
) => ({
  name,
  servingGrams,
  per100g: { kcal, protein, carbs, fat } satisfies MacrosProps,
});

/** Catálogo inicial (valores aproximados por 100 g). */
export const DEFAULT_FOODS = [
  f('Pechuga de pollo cocida', 165, 31, 0, 3.6, 150),
  f('Arroz blanco cocido', 130, 2.7, 28.2, 0.3, 150),
  f('Huevo entero', 143, 12.6, 0.7, 9.5, 50),
  f('Clara de huevo', 52, 10.9, 0.7, 0.2, 33),
  f('Avena en hojuelas', 389, 16.9, 66.3, 6.9, 40),
  f('Plátano', 89, 1.1, 22.8, 0.3, 120),
  f('Proteína whey', 400, 80, 8, 6, 30),
  f('Atún en agua (escurrido)', 116, 25.5, 0, 0.8, 120),
  f('Palta', 160, 2, 8.5, 14.7, 70),
  f('Aceite de oliva', 884, 0, 0, 100, 10),
  f('Pan integral', 247, 13, 41, 3.4, 60),
  f('Leche entera', 61, 3.2, 4.8, 3.3, 250),
  f('Yogur griego natural', 97, 9, 3.6, 5, 170),
  f('Papa sancochada', 87, 1.9, 20.1, 0.1, 200),
  f('Camote sancochado', 90, 2, 20.7, 0.2, 200),
  f('Lentejas cocidas', 116, 9, 20.1, 0.4, 200),
  f('Quinua cocida', 120, 4.4, 21.3, 1.9, 150),
  f('Salmón', 208, 20, 0, 13, 150),
  f('Carne de res magra', 217, 26, 0, 12, 150),
  f('Manzana', 52, 0.3, 13.8, 0.2, 180),
  f('Brócoli', 34, 2.8, 6.6, 0.4, 100),
  f('Almendras', 579, 21.2, 21.6, 49.9, 30),
  f('Mantequilla de maní', 588, 25, 20, 50, 32),
  f('Queso fresco', 264, 18, 3, 20, 30),
  f('Pasta cocida', 158, 5.8, 30.9, 0.9, 180),
  f('Frejoles cocidos', 127, 8.7, 22.8, 0.5, 150),
] as const;
