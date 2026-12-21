import type { UserId } from '@/shared/domain/UserId';

/** Se ejecuta tras registrar un usuario (p. ej. cargar ejercicios y alimentos por defecto). */
export interface UserOnboarding {
  onUserRegistered(userId: UserId): Promise<void>;
}
