import type { Clock } from '@/shared/application/ports/Clock';
import type { LoginRateLimiter } from '../../application/ports/LoginRateLimiter';

/** Ventana fija por clave: `maxAttempts` fallos cada `windowMs`. Suficiente para una sola instancia. */
export class InMemoryLoginRateLimiter implements LoginRateLimiter {
  private readonly attempts = new Map<string, { count: number; resetAt: number }>();

  constructor(
    private readonly clock: Clock,
    private readonly maxAttempts = 10,
    private readonly windowMs = 15 * 60 * 1000,
  ) {}

  private entry(key: string) {
    const now = this.clock.now().getTime();
    const current = this.attempts.get(key);
    if (!current || current.resetAt <= now) {
      const fresh = { count: 0, resetAt: now + this.windowMs };
      this.attempts.set(key, fresh);
      return fresh;
    }
    return current;
  }

  isAllowed(key: string): boolean {
    return this.entry(key).count < this.maxAttempts;
  }

  registerFailure(key: string): void {
    this.entry(key).count += 1;
    if (this.attempts.size > 10_000) this.prune();
  }

  reset(key: string): void {
    this.attempts.delete(key);
  }

  private prune() {
    const now = this.clock.now().getTime();
    for (const [k, v] of this.attempts) if (v.resetAt <= now) this.attempts.delete(k);
  }
}
