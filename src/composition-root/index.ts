import { UserId } from '@/shared/domain/UserId';
import { getContainer } from './container';

export { getContainer, type Container } from './container';
export { checkHealth } from './health';
export type { UserId } from '@/shared/domain/UserId';

export const asUserId = (value: string): UserId => UserId.from(value);

/** Fecha local de hoy (AAAA-MM-DD) según la zona horaria configurada (TZ). */
export function todayIso(): string {
  return getContainer().clock.today().value;
}

/** Forma mínima de un error de dominio, para mapearlo en la UI sin importar el dominio. */
export interface AppError {
  code: string;
  message: string;
  field?: string;
}
