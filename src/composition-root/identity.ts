import type { UserOnboarding } from '@/modules/identity/application/ports/UserOnboarding';
import {
  ChangePassword,
  GetSessionUser,
  GetSetupStatus,
  Login,
  Logout,
  RegisterUser,
} from '@/modules/identity/application/use-cases';
import { DrizzleSessionRepository } from '@/modules/identity/infrastructure/persistence/drizzle/DrizzleSessionRepository';
import { DrizzleUserRepository } from '@/modules/identity/infrastructure/persistence/drizzle/DrizzleUserRepository';
import { HmacSessionTokenService } from '@/modules/identity/infrastructure/security/HmacSessionTokenService';
import { InMemoryLoginRateLimiter } from '@/modules/identity/infrastructure/security/InMemoryLoginRateLimiter';
import { ScryptPasswordHasher } from '@/modules/identity/infrastructure/security/ScryptPasswordHasher';
import type { Infrastructure } from './infrastructure';

export function createIdentityModule(infra: Infrastructure, onboarding: UserOnboarding) {
  const { db, clock, ids, config } = infra;
  const users = new DrizzleUserRepository(db);
  const sessions = new DrizzleSessionRepository(db);
  const hasher = new ScryptPasswordHasher();
  const tokens = new HmacSessionTokenService(config.sessionSecret);
  const rateLimiter = new InMemoryLoginRateLimiter(clock);
  const allowRegistration = config.allowRegistration;

  return {
    getSetupStatus: new GetSetupStatus({ users, allowRegistration }),
    registerUser: new RegisterUser({
      users,
      sessions,
      hasher,
      tokens,
      onboarding,
      ids,
      clock,
      allowRegistration,
    }),
    login: new Login({ users, sessions, hasher, tokens, rateLimiter, clock }),
    logout: new Logout({ sessions, tokens }),
    getSessionUser: new GetSessionUser({ users, sessions, tokens, clock }),
    changePassword: new ChangePassword({ users, sessions, hasher, tokens, clock }),
  };
}
