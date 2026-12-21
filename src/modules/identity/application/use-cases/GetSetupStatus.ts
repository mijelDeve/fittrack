import type { SetupStatusDto } from '../dto';
import type { UserRepository } from '../ports/UserRepository';

export class GetSetupStatus {
  constructor(private readonly deps: { users: UserRepository; allowRegistration: boolean }) {}

  async execute(): Promise<SetupStatusDto> {
    const needsSetup = (await this.deps.users.count()) === 0;
    return { needsSetup, registrationOpen: needsSetup || this.deps.allowRegistration };
  }
}
