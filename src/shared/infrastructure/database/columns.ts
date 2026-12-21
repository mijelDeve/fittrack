import { customType } from 'drizzle-orm/pg-core';

/** `numeric` de Postgres mapeado a number de JS (los valores de la app caben de sobra). */
export const decimal = customType<{
  data: number;
  driverData: string;
  config: { precision?: number; scale?: number };
}>({
  dataType(config) {
    return config?.precision ? `numeric(${config.precision}, ${config.scale ?? 0})` : 'numeric';
  },
  fromDriver(value) {
    return Number(value);
  },
  toDriver(value) {
    return String(value);
  },
});
