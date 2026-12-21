import type { Clock } from '@/shared/application/ports/Clock';
import type { IdGenerator } from '@/shared/application/ports/IdGenerator';
import { DomainError } from '@/shared/domain/DomainError';
import { err, ok, type Result } from '@/shared/domain/Result';
import { UserId } from '@/shared/domain/UserId';
import { validatePassword } from '../../domain/PasswordPolicy';
import { User } from '../../domain/User';
import { Username } from '../../domain/Username';
import type { AuthSessionDto } from '../dto';
import type { PasswordHasher } from '../ports/PasswordHasher';
import type { SessionRepository } from '../ports/SessionRepository';
import type { SessionTokenService } from '../ports/SessionTokenService';
import type { UserOnboarding } from '../ports/UserOnboarding';
import type { UserRepository } from '../ports/UserRepository';
import { issueSession } from './issueSession';

export interface RegisterUserInput {
  username: string;
  password: string;
}

/**
 * Registra un usuario. El primero siempre puede registrarse; después el registro
 * queda cerrado salvo ALLOW_REGISTRATION=true.
 */
export class RegisterUser {
  constructor(
    private readonly deps: {
      users: UserRepository;
      sessions: SessionRepository;
      hasher: PasswordHasher;
      tokens: SessionTokenService;
      onboarding: UserOnboarding;
      ids: IdGenerator;
      clock: Clock;
      allowRegistration: boolean;
    },
  ) {}

  async execute(input: RegisterUserInput): Promise<Result<AuthSessionDto, DomainError>> {
    const { users } = this.deps;
    if ((await users.count()) > 0 && !this.deps.allowRegistration) {
      return err(DomainError.forbidden('El registro está cerrado'));
    }
    const username = Username.create(input.username);
    if (!username.ok) return username;
    const password = validatePassword(input.password);
    if (!password.ok) return password;
    if (await users.findByUsername(username.value.value)) {
      return err(DomainError.conflict('Ese usuario ya existe', 'username'));
    }

    const user = User.register({
      id: UserId.from(this.deps.ids.next()),
      username: username.value,
      passwordHash: await this.deps.hasher.hash(password.value),
      now: this.deps.clock.now(),
    });
    await users.save(user);
    await this.deps.onboarding.onUserRegistered(user.id);
    return ok(await issueSession(this.deps, user.id));
  }
}
