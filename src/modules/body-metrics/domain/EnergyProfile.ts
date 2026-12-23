import type { DateOnly } from '@/shared/domain/DateOnly';
import { DomainError } from '@/shared/domain/DomainError';
import { err, ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';

export const SEXES = ['male', 'female'] as const;
export type Sex = (typeof SEXES)[number];

/** Factores de actividad habituales para pasar de la TMB al gasto total. */
export const ACTIVITY_FACTORS = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
} as const;
export type ActivityLevel = keyof typeof ACTIVITY_FACTORS;
export const ACTIVITY_LEVELS = Object.keys(ACTIVITY_FACTORS) as ActivityLevel[];

/** Ajuste diario sobre el gasto total, en kcal (negativo = déficit). */
export const ENERGY_GOAL_ADJUSTMENTS = {
  maintain: { min: 0, max: 0 },
  lose_mild: { min: -300, max: -200 },
  lose_moderate: { min: -400, max: -300 },
  lose_fast: { min: -600, max: -500 },
  gain: { min: 200, max: 300 },
} as const;
export type EnergyGoal = keyof typeof ENERGY_GOAL_ADJUSTMENTS;
export const ENERGY_GOALS = Object.keys(ENERGY_GOAL_ADJUSTMENTS) as EnergyGoal[];

export const MIN_HEIGHT_CM = 100;
export const MAX_HEIGHT_CM = 250;
export const MIN_AGE = 15;
export const MAX_AGE = 100;
/** Incertidumbre del gasto total estimado (±6 %). */
const TDEE_MARGIN = 0.06;
const LB_TO_KG = 0.45359237;

export interface Range {
  min: number;
  max: number;
}

export interface EnergyEstimate {
  age: number;
  bmr: number;
  tdee: number;
  tdeeRange: Range;
  adjustment: Range;
  target: Range;
}

export interface EnergyProfileProps {
  userId: UserId;
  sex: Sex;
  birthDate: DateOnly;
  heightCm: number;
  activityLevel: ActivityLevel;
  goal: EnergyGoal;
}

const roundTo = (value: number, step: number) => Math.round(value / step) * step;

/** Años cumplidos en `today`. */
export function ageOn(birthDate: DateOnly, today: DateOnly): number {
  // AAAA-MM-DD: el año se compara como número y el resto («MM-DD») como texto
  const years = Number(today.value.slice(0, 4)) - Number(birthDate.value.slice(0, 4));
  return today.value.slice(5) < birthDate.value.slice(5) ? years - 1 : years;
}

export function toKg(weight: number, unit: 'kg' | 'lb'): number {
  return unit === 'lb' ? weight * LB_TO_KG : weight;
}

/**
 * Datos para estimar el gasto calórico: TMB con Mifflin-St Jeor, gasto total con el
 * factor de actividad y meta diaria según el objetivo.
 */
export class EnergyProfile {
  private constructor(readonly props: Readonly<EnergyProfileProps>) {}

  static create(props: EnergyProfileProps, today: DateOnly): Result<EnergyProfile, DomainError> {
    if (!SEXES.includes(props.sex)) return err(DomainError.validation('Elige el sexo', 'sex'));
    const age = ageOn(props.birthDate, today);
    if (age < MIN_AGE || age > MAX_AGE) {
      return err(
        DomainError.validation(
          `La edad debe estar entre ${MIN_AGE} y ${MAX_AGE} años`,
          'birthDate',
        ),
      );
    }
    const h = props.heightCm;
    if (!Number.isFinite(h) || h < MIN_HEIGHT_CM || h > MAX_HEIGHT_CM) {
      return err(
        DomainError.validation(
          `La altura debe estar entre ${MIN_HEIGHT_CM} y ${MAX_HEIGHT_CM} cm`,
          'heightCm',
        ),
      );
    }
    if (!ACTIVITY_LEVELS.includes(props.activityLevel))
      return err(DomainError.validation('Elige el nivel de actividad', 'activityLevel'));
    if (!ENERGY_GOALS.includes(props.goal))
      return err(DomainError.validation('Elige un objetivo', 'goal'));
    return ok(new EnergyProfile({ ...props, heightCm: Math.round(h * 10) / 10 }));
  }

  static restore(props: EnergyProfileProps) {
    return new EnergyProfile(props);
  }

  /**
   * Estimación para un peso en kg. Se redondea como se comunica a una persona:
   * la TMB a 5 kcal y el resto a 50 kcal, porque la precisión real es menor.
   */
  estimate(weightKg: number, today: DateOnly): EnergyEstimate {
    const { sex, birthDate, heightCm, activityLevel, goal } = this.props;
    const age = ageOn(birthDate, today);
    const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'male' ? 5 : -161);
    const tdee = roundTo(bmr * ACTIVITY_FACTORS[activityLevel], 50);
    const adjustment = ENERGY_GOAL_ADJUSTMENTS[goal];
    return {
      age,
      bmr: roundTo(bmr, 5),
      tdee,
      tdeeRange: {
        min: roundTo(tdee * (1 - TDEE_MARGIN), 50),
        max: roundTo(tdee * (1 + TDEE_MARGIN), 50),
      },
      adjustment: { ...adjustment },
      target: { min: tdee + adjustment.min, max: tdee + adjustment.max },
    };
  }
}
