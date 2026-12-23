import { DomainError } from '@/shared/domain/DomainError';
import { Entity } from '@/shared/domain/Entity';
import { err, ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import { Macros, type MacrosProps } from './Macros';

export const FOOD_NAME_MAX = 80;
export const MAX_GRAMS = 5000;

// Error típico: escribir los valores de la ración entera en lugar de los de 100 g
const PER_100G_HINT =
  'Si son los valores de toda la ración, divídelos entre sus gramos y multiplícalos por 100.';

export function validateFoodName(raw: string): Result<string, DomainError> {
  const name = raw.trim().replace(/\s+/g, ' ');
  if (!name) return err(DomainError.validation('El nombre es obligatorio', 'name'));
  if (name.length > FOOD_NAME_MAX)
    return err(DomainError.validation(`Máximo ${FOOD_NAME_MAX} caracteres`, 'name'));
  return ok(name);
}

export function validateGrams(grams: number, field = 'grams'): Result<number, DomainError> {
  if (!Number.isFinite(grams) || grams <= 0)
    return err(DomainError.validation('Los gramos deben ser mayores que 0', field));
  if (grams > MAX_GRAMS) return err(DomainError.validation(`Máximo ${MAX_GRAMS} g`, field));
  return ok(Math.round(grams * 10) / 10);
}

export interface FoodProps {
  id: string;
  userId: UserId;
  name: string;
  /** Valores por 100 g */
  per100g: MacrosProps;
  servingGrams: number;
}

/** Alimento del catálogo con sus valores por 100 g. */
export class Food extends Entity {
  private constructor(
    id: string,
    readonly userId: UserId,
    readonly name: string,
    readonly per100g: Macros,
    readonly servingGrams: number,
  ) {
    super(id);
  }

  static create(props: FoodProps): Result<Food, DomainError> {
    const name = validateFoodName(props.name);
    if (!name.ok) return name;
    // Por 100 g no puede haber más de 100 g de macros ni más de 900 kcal
    const macros = Macros.create(props.per100g);
    if (!macros.ok) return macros;
    const m = macros.value;
    if (m.kcal > 900)
      return err(
        DomainError.validation(`Más de 900 kcal por 100 g no es posible. ${PER_100G_HINT}`, 'kcal'),
      );
    if (m.protein + m.carbs + m.fat > 100.5) {
      return err(
        DomainError.validation(
          `Proteína + carbohidratos + grasa suman más de 100 g por cada 100 g. ${PER_100G_HINT}`,
          'protein',
        ),
      );
    }
    const serving = validateGrams(props.servingGrams, 'servingGrams');
    if (!serving.ok) return serving;
    return ok(new Food(props.id, props.userId, name.value, m, serving.value));
  }

  static restore(props: FoodProps) {
    return new Food(
      props.id,
      props.userId,
      props.name,
      Macros.unsafe(props.per100g),
      props.servingGrams,
    );
  }

  /** Macros para una cantidad en gramos. */
  macrosFor(grams: number): Macros {
    return this.per100g.scale(grams / 100);
  }
}
