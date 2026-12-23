import type { UserId } from '@/shared/domain/UserId';
import type { EnergyProfile } from '../../../domain/EnergyProfile';
import type { EnergyProfileRepository } from '../../../application/ports/EnergyProfileRepository';

export class InMemoryEnergyProfileRepository implements EnergyProfileRepository {
  readonly items = new Map<string, EnergyProfile>();

  async get(userId: UserId) {
    return this.items.get(userId) ?? null;
  }
  async save(profile: EnergyProfile) {
    this.items.set(profile.props.userId, profile);
  }
}
