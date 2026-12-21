import type { Clock } from '@/shared/application/ports/Clock';
import { DomainError } from '@/shared/domain/DomainError';
import { err, ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import { validatePassword } from '../../domain/PasswordPolicy';
import type { AuthSessionDto } from '../dto';
import type { PasswordHasher } from '../ports/PasswordHasher';
import type { SessionRepository } from '../ports/SessionRepository';
import type { SessionTokenService } from '../ports/SessionTokenService';
import type { UserRepository } from '../ports/UserRepository';
import { issueSession } from './issueSession';

export interface ChangePasswordInput {
  userId: UserId;
  currentPassword: string;
  newPassword: string;
}

/** Cambia la contraseña, cierra todas las sesiones y abre una nueva para el dispositivo actual. */
export class ChangePassword {
  constructor(
    private readonly deps: {
      users: UserRepository;
      sessions: SessionRepository;
      hasher: PasswordHasher;
      tokens: SessionTokenService;
      clock: Clock;
    },
  ) {}

  async execute(input: ChangePasswordInput): Promise<Result<AuthSessionDto, DomainError>> {
    const user = await this.deps.users.findById(input.userId);
    if (!user) return err(DomainError.unauthorized());
    if (!(await this.deps.hasher.verify(input.currentPassword, user.passwordHash))) {
      return err(DomainError.validation('La contraseña actual no es correcta', 'currentPassword'));
    }
    const valid = validatePassword(input.newPassword, 'newPassword');
    if (!valid.ok) return valid;
    user.changePasswordHash(await this.deps.hasher.hash(valid.value));
    await this.deps.users.save(user);
    await this.deps.sessions.deleteAllForUser(user.id);
    return ok(await issueSession(this.deps, user.id));
  }
}
