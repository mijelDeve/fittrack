import type { EnergyProfile } from '../../domain/EnergyProfile';
import type { EnergyProfileDto } from '../dto';

export function toEnergyProfileDto(profile: EnergyProfile): EnergyProfileDto {
  const { sex, birthDate, heightCm, activityLevel, goal } = profile.props;
  return { sex, birthDate: birthDate.value, heightCm, activityLevel, goal };
}
