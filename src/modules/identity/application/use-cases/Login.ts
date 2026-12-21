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
  /** Hash de una contraseña cualquiera: se verifica contra él cuando el usuario no existe. */
  private dummyHash: Promise<string> | undefined;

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
    // Siempre se calcula un hash, exista o no el usuario, para no revelar qué usuarios existen por el tiempo de respuesta
    this.dummyHash ??= this.deps.hasher.hash('fittrack-usuario-inexistente');
    const hash = user?.passwordHash ?? (await this.dummyHash);
    const valid = (await this.deps.hasher.verify(input.password, hash)) && user !== null;
    if (!user || !valid) {
      rateLimiter.registerFailure(input.clientKey);
      return err(DomainError.unauthorized(INVALID));
    }
    rateLimiter.reset(input.clientKey);
    return ok(await issueSession(this.deps, user.id));
  }
}
