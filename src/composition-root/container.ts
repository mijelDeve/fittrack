import type { UserOnboarding } from '@/modules/identity/application/ports/UserOnboarding';
import type { UserId } from '@/shared/domain/UserId';
import { logger } from '@/shared/infrastructure/logger';
import { createBackupModule } from './backup';
import { createBodyMetricsModule } from './body-metrics';
import { createIdentityModule } from './identity';
import { createInfrastructure } from './infrastructure';
import { createNutritionModule } from './nutrition';
import { createProgressModule } from './progress';
import { createTrainingModule } from './training';

function buildContainer() {
  const infra = createInfrastructure();
  const training = createTrainingModule(infra);
  const nutrition = createNutritionModule(infra);
  const bodyMetrics = createBodyMetricsModule(infra);
  const progress = createProgressModule(infra, nutrition);

  // Al registrar un usuario se cargan los catálogos iniciales de cada módulo
  const onboarding: UserOnboarding = {
    async onUserRegistered(userId: UserId) {
      await training.seedDefaultExercises.execute(userId);
      await nutrition.seedDefaultFoods.execute(userId);
      logger.info('Usuario registrado y catálogos iniciales cargados', { userId });
    },
  };

  return {
    clock: infra.clock,
    config: { cookieSecure: infra.config.cookieSecure },
    identity: createIdentityModule(infra, onboarding),
    training,
    nutrition,
    bodyMetrics,
    progress,
    backup: createBackupModule(infra),
  };
}

export type Container = ReturnType<typeof buildContainer>;

const globalForContainer = globalThis as unknown as { __fittrackContainer?: Container };

/** Contenedor de dependencias (perezoso: no conecta a la base de datos durante el build). */
export function getContainer(): Container {
  globalForContainer.__fittrackContainer ??= buildContainer();
  return globalForContainer.__fittrackContainer;
}
