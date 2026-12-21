import { eq } from 'drizzle-orm';
import type { Database } from '@/shared/infrastructure/database/client';
import { UserId } from '@/shared/domain/UserId';
import { Session } from '../../../domain/Session';
import type { SessionRepository } from '../../../application/ports/SessionRepository';
import { sessions } from './schema';

export class DrizzleSessionRepository implements SessionRepository {
  constructor(private readonly db: Database) {}

  async save(session: Session): Promise<void> {
    await this.db
      .insert(sessions)
      .values({ tokenHash: session.tokenHash, userId: session.userId, expiresAt: session.expiresAt })
      .onConflictDoUpdate({ target: sessions.tokenHash, set: { expiresAt: session.expiresAt } });
  }

  async findByTokenHash(tokenHash: string): Promise<Session | null> {
    const [row] = await this.db.select().from(sessions).where(eq(sessions.tokenHash, tokenHash));
    return row
      ? Session.restore({ tokenHash: row.tokenHash, userId: UserId.from(row.userId), expiresAt: row.expiresAt })
      : null;
  }

  async delete(tokenHash: string): Promise<void> {
    await this.db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
  }

  async deleteAllForUser(userId: UserId): Promise<void> {
    await this.db.delete(sessions).where(eq(sessions.userId, userId));
  }
}
