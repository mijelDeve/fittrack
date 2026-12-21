import type { Clock } from '@/shared/application/ports/Clock';
import type { SessionUserDto } from '../dto';
import type { SessionRepository } from '../ports/SessionRepository';
import type { SessionTokenService } from '../ports/SessionTokenService';
import type { UserRepository } from '../ports/UserRepository';

/** Resuelve el usuario de un token de sesión. Borra sesiones caducadas y renueva las que van a caducar. */
export class GetSessionUser {
  constructor(
    private readonly deps: {
      users: UserRepository;
      sessions: SessionRepository;
      tokens: SessionTokenService;
      clock: Clock;
    },
  ) {}

  async execute(token: string | undefined): Promise<SessionUserDto | null> {
    if (!token) return null;
    const { sessions, clock } = this.deps;
    const tokenHash = this.deps.tokens.hash(token);
    const session = await sessions.findByTokenHash(tokenHash);
    if (!session) return null;
    const now = clock.now();
    if (session.isExpired(now)) {
      await sessions.delete(tokenHash);
      return null;
    }
    const user = await this.deps.users.findById(session.userId);
    if (!user) return null;
    if (session.needsRenewal(now)) await sessions.save(session.renewed(now));
    return { userId: user.id, username: user.username };
  }
}
