import { DateOnly } from '@/shared/domain/DateOnly';
import type { UserId } from '@/shared/domain/UserId';
import { EnergyProfile, toKg, type EnergyEstimate } from '../domain/EnergyProfile';
import type { EnergyProfileDto } from './dto';

/**
 * Estimación de gasto calórico para un perfil y un peso (en la unidad del usuario).
 * Devuelve null si algún dato no es válido. Sirve también para la vista previa en vivo.
 */
export function estimateEnergy(input: {
  profile: EnergyProfileDto;
  weight: number;
  weightUnit: 'kg' | 'lb';
  today: string;
}): EnergyEstimate | null {
  const today = DateOnly.parse(input.today);
  const birthDate = DateOnly.parse(input.profile.birthDate);
  if (!today.ok || !birthDate.ok || !Number.isFinite(input.weight) || input.weight <= 0)
    return null;
  const profile = EnergyProfile.create(
    { ...input.profile, userId: '' as UserId, birthDate: birthDate.value },
    today.value,
  );
  if (!profile.ok) return null;
  return profile.value.estimate(toKg(input.weight, input.weightUnit), today.value);
}
