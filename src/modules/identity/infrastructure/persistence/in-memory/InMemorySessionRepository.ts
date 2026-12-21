import type { UserId } from '@/shared/domain/UserId';
import type { Session } from '../../../domain/Session';
import type { SessionRepository } from '../../../application/ports/SessionRepository';

export class InMemorySessionRepository implements SessionRepository {
  readonly items = new Map<string, Session>();
  async save(session: Session) {
    this.items.set(session.tokenHash, session);
  }
  async findByTokenHash(tokenHash: string) {
    return this.items.get(tokenHash) ?? null;
  }
  async delete(tokenHash: string) {
    this.items.delete(tokenHash);
  }
  async deleteAllForUser(userId: UserId) {
    for (const [k, s] of this.items) if (s.userId === userId) this.items.delete(k);
  }
}
