import type { UserId } from '@/shared/domain/UserId';

export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
/** Si a la sesión le queda menos que esto, se renueva al usarla. */
export const SESSION_RENEW_THRESHOLD_MS = 15 * 24 * 60 * 60 * 1000;

export class Session {
  private constructor(
    readonly tokenHash: string,
    readonly userId: UserId,
    readonly expiresAt: Date,
  ) {}

  static start(tokenHash: string, userId: UserId, now: Date): Session {
    return new Session(tokenHash, userId, new Date(now.getTime() + SESSION_TTL_MS));
  }

  static restore(props: { tokenHash: string; userId: UserId; expiresAt: Date }) {
    return new Session(props.tokenHash, props.userId, props.expiresAt);
  }

  isExpired(now: Date): boolean {
    return this.expiresAt.getTime() <= now.getTime();
  }

  needsRenewal(now: Date): boolean {
    return this.expiresAt.getTime() - now.getTime() < SESSION_RENEW_THRESHOLD_MS;
  }

  renewed(now: Date): Session {
    return new Session(this.tokenHash, this.userId, new Date(now.getTime() + SESSION_TTL_MS));
  }
}
