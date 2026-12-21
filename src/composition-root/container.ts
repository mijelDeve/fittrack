import type { UserOnboarding } from '@/modules/identity/application/ports/UserOnboarding';
import type { UserId } from '@/shared/domain/UserId';
import { logger } from '@/shared/infrastructure/logger';
import { createIdentityModule } from './identity';
import { createInfrastructure } from './infrastructure';
import { createTrainingModule } from './training';

function buildContainer() {
  const infra = createInfrastructure();
  const training = createTrainingModule(infra);

  // Al registrar un usuario se cargan los catálogos iniciales de cada módulo
  const onboarding: UserOnboarding = {
    async onUserRegistered(userId: UserId) {
      await training.seedDefaultExercises.execute(userId);
      logger.info('Usuario registrado y catálogos iniciales cargados', { userId });
    },
  };

  return {
    clock: infra.clock,
    config: { cookieSecure: infra.config.cookieSecure },
    identity: createIdentityModule(infra, onboarding),
    training,
  };
}

export type Container = ReturnType<typeof buildContainer>;

const globalForContainer = globalThis as unknown as { __fittrackContainer?: Container };

/** Contenedor de dependencias (perezoso: no conecta a la base de datos durante el build). */
export function getContainer(): Container {
  globalForContainer.__fittrackContainer ??= buildContainer();
  return globalForContainer.__fittrackContainer;
}
