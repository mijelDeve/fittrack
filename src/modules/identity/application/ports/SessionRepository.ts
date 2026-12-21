import type { UserId } from '@/shared/domain/UserId';
import type { Session } from '../../domain/Session';

export interface SessionRepository {
  save(session: Session): Promise<void>;
  findByTokenHash(tokenHash: string): Promise<Session | null>;
  delete(tokenHash: string): Promise<void>;
  deleteAllForUser(userId: UserId): Promise<void>;
}
