import type { Clock } from '@/shared/application/ports/Clock';
import { DomainError } from '@/shared/domain/DomainError';
import { err, ok, type Result } from '@/shared/domain/Result';
import type { AuthSessionDto } from '../dto';
import type { LoginRateLimiter } from '../ports/LoginRateLimiter';
import type { PasswordHasher } from '../ports/PasswordHasher';
import type { SessionRepository } from '../ports/SessionRepository';
import type { SessionTokenService } from '../ports/SessionTokenService';
import type { UserRepository } from '../ports/UserRepository';
import { issueSession } from './issueSession';

export interface LoginInput {
  username: string;
  password: string;
  /** Clave del rate limit (normalmente la IP del cliente). */
  clientKey: string;
}

const INVALID = 'Usuario o contraseña incorrectos';

export class Login {
  constructor(
    private readonly deps: {
      users: UserRepository;
      sessions: SessionRepository;
      hasher: PasswordHasher;
      tokens: SessionTokenService;
      rateLimiter: LoginRateLimiter;
      clock: Clock;
    },
  ) {}

  async execute(input: LoginInput): Promise<Result<AuthSessionDto, DomainError>> {
    const { rateLimiter } = this.deps;
    if (!rateLimiter.isAllowed(input.clientKey)) {
      return err(DomainError.rateLimited('Demasiados intentos. Espera unos minutos.'));
    }
    const user = await this.deps.users.findByUsername(input.username.trim().toLowerCase());
    const valid = user ? await this.deps.hasher.verify(input.password, user.passwordHash) : false;
    if (!user || !valid) {
      rateLimiter.registerFailure(input.clientKey);
      return err(DomainError.unauthorized(INVALID));
    }
    rateLimiter.reset(input.clientKey);
    return ok(await issueSession(this.deps, user.id));
  }
}
