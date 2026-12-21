import type { DateOnly } from '../../domain/DateOnly';

export interface Clock {
  now(): Date;
  /** Fecha local de hoy según la zona horaria configurada. */
  today(): DateOnly;
}
