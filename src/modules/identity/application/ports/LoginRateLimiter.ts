export interface LoginRateLimiter {
  /** true si la clave (IP) todavía puede intentar iniciar sesión. */
  isAllowed(key: string): boolean;
  registerFailure(key: string): void;
  reset(key: string): void;
}
