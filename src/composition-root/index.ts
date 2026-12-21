import { UserId } from '@/shared/domain/UserId';

export { getContainer, type Container } from './container';
export { checkHealth } from './health';
export type { UserId } from '@/shared/domain/UserId';

export const asUserId = (value: string): UserId => UserId.from(value);

/** Forma mínima de un error de dominio, para mapearlo en la UI sin importar el dominio. */
export interface AppError {
  code: string;
  message: string;
  field?: string;
}
