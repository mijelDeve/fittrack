import { DomainError } from '@/shared/domain/DomainError';
import { round } from '@/shared/domain/numbers';
import { err, ok, type Result } from '@/shared/domain/Result';

export interface MacrosProps {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

const LABELS: Record<keyof MacrosProps, string> = {
  kcal: 'calorías',
  protein: 'proteína',
  carbs: 'carbohidratos',
  fat: 'grasa',
};

/** Calorías y macronutrientes en gramos. Inmutable. */
export class Macros implements MacrosProps {
  private constructor(
    readonly kcal: number,
    readonly protein: number,
    readonly carbs: number,
    readonly fat: number,
  ) {}

  static readonly ZERO = new Macros(0, 0, 0, 0);

  static create(props: MacrosProps, max = 100_000): Result<Macros, DomainError> {
    for (const key of ['kcal', 'protein', 'carbs', 'fat'] as const) {
      const v = props[key];
      if (!Number.isFinite(v) || v < 0)
        return err(DomainError.validation(`El valor de ${LABELS[key]} no puede ser negativo`, key));
      if (v > max)
        return err(DomainError.validation(`El valor de ${LABELS[key]} es demasiado alto`, key));
    }
    return ok(
      new Macros(
        round(props.kcal, 1),
        round(props.protein, 2),
        round(props.carbs, 2),
        round(props.fat, 2),
      ),
    );
  }

  static unsafe(props: MacrosProps): Macros {
    return new Macros(props.kcal, props.protein, props.carbs, props.fat);
  }

  /** Multiplica todos los valores (p. ej. gramos / 100). */
  scale(factor: number): Macros {
    return new Macros(
      round(this.kcal * factor, 1),
      round(this.protein * factor, 2),
      round(this.carbs * factor, 2),
      round(this.fat * factor, 2),
    );
  }

  add(other: MacrosProps): Macros {
    return new Macros(
      round(this.kcal + other.kcal, 1),
      round(this.protein + other.protein, 2),
      round(this.carbs + other.carbs, 2),
      round(this.fat + other.fat, 2),
    );
  }

  static sum(list: readonly MacrosProps[]): Macros {
    return list.reduce<Macros>((acc, m) => acc.add(m), Macros.ZERO);
  }

  toJSON(): MacrosProps {
    return { kcal: this.kcal, protein: this.protein, carbs: this.carbs, fat: this.fat };
  }
}
