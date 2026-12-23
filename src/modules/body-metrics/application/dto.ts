import type { ActivityLevel, EnergyEstimate, EnergyGoal, Sex } from '../domain/EnergyProfile';

export type {
  ActivityLevel,
  EnergyEstimate,
  EnergyGoal,
  Range,
  Sex,
} from '../domain/EnergyProfile';
export {
  ACTIVITY_FACTORS,
  ACTIVITY_LEVELS,
  ENERGY_GOAL_ADJUSTMENTS,
  ENERGY_GOALS,
  MAX_HEIGHT_CM,
  MIN_HEIGHT_CM,
  SEXES,
} from '../domain/EnergyProfile';

export interface BodyWeightDto {
  date: string;
  weight: number;
}

export interface EnergyProfileDto {
  sex: Sex;
  /** AAAA-MM-DD */
  birthDate: string;
  heightCm: number;
  activityLevel: ActivityLevel;
  goal: EnergyGoal;
}

export interface EnergyOverviewDto {
  profile: EnergyProfileDto | null;
  /** Último peso registrado, en la unidad del usuario */
  latestWeight: BodyWeightDto | null;
  today: string;
  /** null si falta el perfil o el peso */
  estimate: EnergyEstimate | null;
}
