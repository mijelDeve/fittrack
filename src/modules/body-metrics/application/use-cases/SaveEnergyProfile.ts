import type { Clock } from '@/shared/application/ports/Clock';
import { DateOnly } from '@/shared/domain/DateOnly';
import { DomainError } from '@/shared/domain/DomainError';
import { err, ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import { EnergyProfile } from '../../domain/EnergyProfile';
import type { EnergyProfileDto } from '../dto';
import type { EnergyProfileRepository } from '../ports/EnergyProfileRepository';
import { toEnergyProfileDto } from './energyMappers';

/** Guarda los datos con los que se estima el gasto calórico. */
export class SaveEnergyProfile {
  constructor(private readonly deps: { profiles: EnergyProfileRepository; clock: Clock }) {}

  async execute(
    userId: UserId,
    input: EnergyProfileDto,
  ): Promise<Result<EnergyProfileDto, DomainError>> {
    const birthDate = DateOnly.parse(input.birthDate);
    if (!birthDate.ok)
      return err(DomainError.validation('Fecha de nacimiento inválida', 'birthDate'));
    const profile = EnergyProfile.create(
      { ...input, userId, birthDate: birthDate.value },
      this.deps.clock.today(),
    );
    if (!profile.ok) return profile;
    await this.deps.profiles.save(profile.value);
    return ok(toEnergyProfileDto(profile.value));
  }
}
