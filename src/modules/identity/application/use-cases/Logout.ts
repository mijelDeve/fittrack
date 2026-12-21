import type { SessionRepository } from '../ports/SessionRepository';
import type { SessionTokenService } from '../ports/SessionTokenService';

export class Logout {
  constructor(
    private readonly deps: { sessions: SessionRepository; tokens: SessionTokenService },
  ) {}

  async execute(token: string): Promise<void> {
    await this.deps.sessions.delete(this.deps.tokens.hash(token));
  }
}
