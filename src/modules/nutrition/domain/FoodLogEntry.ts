import type { DateOnly } from '@/shared/domain/DateOnly';
import { DomainError } from '@/shared/domain/DomainError';
import { Entity } from '@/shared/domain/Entity';
import { err, ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import { validateFoodName, validateGrams, type Food } from './Food';
import { Macros, type MacrosProps } from './Macros';
import type { Meal } from './Meal';

export interface FoodLogEntryProps {
  id: string;
  userId: UserId;
  date: DateOnly;
  meal: Meal;
  foodId: string | null;
  name: string;
  grams: number | null;
  macros: MacrosProps;
}

/**
 * Entrada del diario. Guarda una instantánea de los valores nutricionales
 * para que editar o borrar el alimento no altere el histórico.
 */
export class FoodLogEntry extends Entity {
  private constructor(
    id: string,
    readonly userId: UserId,
    readonly date: DateOnly,
    readonly meal: Meal,
    readonly foodId: string | null,
    readonly name: string,
    private _grams: number | null,
    private _macros: Macros,
  ) {
    super(id);
  }

  static fromFood(props: {
    id: string;
    date: DateOnly;
    meal: Meal;
    food: Food;
    grams: number;
  }): Result<FoodLogEntry, DomainError> {
    const grams = validateGrams(props.grams);
    if (!grams.ok) return grams;
    const { food } = props;
    return ok(
      new FoodLogEntry(
        props.id,
        food.userId,
        props.date,
        props.meal,
        food.id,
        food.name,
        grams.value,
        food.macrosFor(grams.value),
      ),
    );
  }

  /** Entrada rápida: sin alimento, con kcal y macros escritos a mano. */
  static quick(props: {
    id: string;
    userId: UserId;
    date: DateOnly;
    meal: Meal;
    name?: string | null;
    macros: MacrosProps;
  }): Result<FoodLogEntry, DomainError> {
    const name = validateFoodName(props.name?.trim() || 'Entrada rápida');
    if (!name.ok) return name;
    const macros = Macros.create(props.macros, 20_000);
    if (!macros.ok) return macros;
    if (
      macros.value.kcal === 0 &&
      macros.value.protein + macros.value.carbs + macros.value.fat === 0
    ) {
      return err(DomainError.validation('Escribe al menos las calorías', 'kcal'));
    }
    return ok(
      new FoodLogEntry(
        props.id,
        props.userId,
        props.date,
        props.meal,
        null,
        name.value,
        null,
        macros.value,
      ),
    );
  }

  static restore(p: FoodLogEntryProps) {
    return new FoodLogEntry(
      p.id,
      p.userId,
      p.date,
      p.meal,
      p.foodId,
      p.name,
      p.grams,
      Macros.unsafe(p.macros),
    );
  }

  get grams() {
    return this._grams;
  }
  get macros() {
    return this._macros;
  }
  get isQuick() {
    return this._grams === null;
  }

  /** Cambia los gramos escalando la instantánea proporcionalmente. */
  changeGrams(grams: number): Result<void, DomainError> {
    if (this._grams === null || this._grams <= 0) {
      return err(
        DomainError.validation('Esta entrada no tiene gramos; edita sus valores', 'grams'),
      );
    }
    const valid = validateGrams(grams);
    if (!valid.ok) return valid;
    this._macros = this._macros.scale(valid.value / this._grams);
    this._grams = valid.value;
    return ok(undefined);
  }

  /** Corrige los valores de una entrada rápida. */
  changeMacros(macros: MacrosProps): Result<void, DomainError> {
    if (!this.isQuick)
      return err(DomainError.validation('Edita los gramos de esta entrada', 'grams'));
    const valid = Macros.create(macros, 20_000);
    if (!valid.ok) return valid;
    this._macros = valid.value;
    return ok(undefined);
  }

  /** Copia la entrada a otro día (y opcionalmente a otra comida). */
  copyTo(id: string, date: DateOnly, meal: Meal = this.meal): FoodLogEntry {
    return new FoodLogEntry(
      id,
      this.userId,
      date,
      meal,
      this.foodId,
      this.name,
      this._grams,
      this._macros,
    );
  }
}
