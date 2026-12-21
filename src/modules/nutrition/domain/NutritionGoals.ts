import { DomainError } from '@/shared/domain/DomainError';
import { err, ok, type Result } from '@/shared/domain/Result';

export const WEIGHT_UNITS = ['kg', 'lb'] as const;
export type WeightUnit = (typeof WEIGHT_UNITS)[number];

export interface NutritionGoalsProps {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  weightUnit: WeightUnit;
}

export const DEFAULT_GOALS: NutritionGoalsProps = {
  kcal: 2200,
  protein: 150,
  carbs: 250,
  fat: 70,
  weightUnit: 'kg',
};

/** Objetivos diarios del usuario y unidad de peso preferida. */
export class NutritionGoals {
  private constructor(readonly props: Readonly<NutritionGoalsProps>) {}

  static create(props: NutritionGoalsProps): Result<NutritionGoals, DomainError> {
    if (!Number.isInteger(props.kcal) || props.kcal < 500 || props.kcal > 10_000) {
      return err(
        DomainError.validation('El objetivo de calorías debe estar entre 500 y 10 000', 'kcal'),
      );
    }
    for (const key of ['protein', 'carbs', 'fat'] as const) {
      const v = props[key];
      if (!Number.isInteger(v) || v < 0 || v > 1000) {
        return err(DomainError.validation('Los macros deben ser enteros entre 0 y 1000 g', key));
      }
    }
    if (!WEIGHT_UNITS.includes(props.weightUnit))
      return err(DomainError.validation('Unidad inválida', 'weightUnit'));
    return ok(new NutritionGoals({ ...props }));
  }

  static defaults(): NutritionGoals {
    return new NutritionGoals(DEFAULT_GOALS);
  }

  static restore(props: NutritionGoalsProps) {
    return new NutritionGoals(props);
  }

  /** kcal que suman los macros objetivo (4/4/9). */
  macroKcal(): number {
    return this.props.protein * 4 + this.props.carbs * 4 + this.props.fat * 9;
  }
}
