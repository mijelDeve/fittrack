export interface AppConfig {
  databaseUrl: string;
  sessionSecret: string;
  allowRegistration: boolean;
  cookieSecure: boolean;
  timeZone: string;
}

let cached: AppConfig | undefined;

function bool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === '') return fallback;
  return ['1', 'true', 'yes', 'si', 'sí'].includes(value.toLowerCase());
}

/** Lee y valida la configuración de entorno (solo la primera vez). */
export function getConfig(): AppConfig {
  if (cached) return cached;
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('Falta la variable de entorno DATABASE_URL');
  const sessionSecret = process.env.SESSION_SECRET ?? '';
  if (sessionSecret.length < 32) {
    throw new Error('SESSION_SECRET debe tener al menos 32 caracteres');
  }
  cached = {
    databaseUrl,
    sessionSecret,
    allowRegistration: bool(process.env.ALLOW_REGISTRATION, false),
    cookieSecure: bool(process.env.COOKIE_SECURE, process.env.NODE_ENV === 'production'),
    timeZone: process.env.TZ || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
  };
  return cached;
}
