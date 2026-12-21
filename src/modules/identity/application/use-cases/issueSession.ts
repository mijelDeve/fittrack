import type { Clock } from '@/shared/application/ports/Clock';
import type { UserId } from '@/shared/domain/UserId';
import { Session } from '../../domain/Session';
import type { AuthSessionDto } from '../dto';
import type { SessionRepository } from '../ports/SessionRepository';
import type { SessionTokenService } from '../ports/SessionTokenService';

export async function issueSession(
  deps: { sessions: SessionRepository; tokens: SessionTokenService; clock: Clock },
  userId: UserId,
): Promise<AuthSessionDto> {
  const token = deps.tokens.generate();
  const session = Session.start(deps.tokens.hash(token), userId, deps.clock.now());
  await deps.sessions.save(session);
  return { token, expiresAt: session.expiresAt };
}
