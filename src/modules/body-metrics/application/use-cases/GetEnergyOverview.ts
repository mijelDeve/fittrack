import type { Clock } from '@/shared/application/ports/Clock';
import type { UserId } from '@/shared/domain/UserId';
import { toKg } from '../../domain/EnergyProfile';
import type { EnergyOverviewDto } from '../dto';
import type { BodyWeightRepository } from '../ports/BodyWeightRepository';
import type { EnergyProfileRepository } from '../ports/EnergyProfileRepository';
import { toEnergyProfileDto } from './energyMappers';

/** Perfil energético, último peso y la estimación de TMB, gasto total y meta. */
export class GetEnergyOverview {
  constructor(
    private readonly deps: {
      profiles: EnergyProfileRepository;
      weights: BodyWeightRepository;
      clock: Clock;
    },
  ) {}

  async execute(userId: UserId, options: { weightUnit: 'kg' | 'lb' }): Promise<EnergyOverviewDto> {
    const today = this.deps.clock.today();
    const [profile, [latest]] = await Promise.all([
      this.deps.profiles.get(userId),
      this.deps.weights.list(userId, { to: today, limit: 1 }),
    ]);
    return {
      profile: profile ? toEnergyProfileDto(profile) : null,
      latestWeight: latest ? { date: latest.date.value, weight: latest.weight } : null,
      today: today.value,
      estimate:
        profile && latest ? profile.estimate(toKg(latest.weight, options.weightUnit), today) : null,
    };
  }
}
