import type { UserId } from '@/shared/domain/UserId';
import { createIdentityModule } from './identity';
import { createInfrastructure } from './infrastructure';

function buildContainer() {
  const infra = createInfrastructure();

  const onboarding = {
    async onUserRegistered(_userId: UserId) {
      // Los módulos que cargan datos iniciales se enganchan aquí.
    },
  };

  return {
    clock: infra.clock,
    config: { cookieSecure: infra.config.cookieSecure },
    identity: createIdentityModule(infra, onboarding),
  };
}

export type Container = ReturnType<typeof buildContainer>;

const globalForContainer = globalThis as unknown as { __fittrackContainer?: Container };

/** Contenedor de dependencias (perezoso: no conecta a la base de datos durante el build). */
export function getContainer(): Container {
  globalForContainer.__fittrackContainer ??= buildContainer();
  return globalForContainer.__fittrackContainer;
}
