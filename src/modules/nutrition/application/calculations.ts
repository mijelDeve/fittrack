import { Macros, type MacrosProps } from '../domain/Macros';

/** Vista previa en vivo: macros de `grams` gramos de un alimento con valores por 100 g. */
export function macrosForGrams(per100g: MacrosProps, grams: number): MacrosProps {
  return Macros.unsafe(per100g)
    .scale(grams / 100)
    .toJSON();
}
