import type { UserId } from '@/shared/domain/UserId';
import type { EnergyProfile } from '../../domain/EnergyProfile';

export interface EnergyProfileRepository {
  get(userId: UserId): Promise<EnergyProfile | null>;
  save(profile: EnergyProfile): Promise<void>;
}
