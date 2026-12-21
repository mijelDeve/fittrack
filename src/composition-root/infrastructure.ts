import type { Clock } from '@/shared/application/ports/Clock';
import type { IdGenerator } from '@/shared/application/ports/IdGenerator';
import { getConfig, type AppConfig } from '@/shared/infrastructure/config';
import { CryptoIdGenerator } from '@/shared/infrastructure/CryptoIdGenerator';
import { getDatabase, type Database } from '@/shared/infrastructure/database/client';
import { SystemClock } from '@/shared/infrastructure/SystemClock';

export interface Infrastructure {
  config: AppConfig;
  db: Database;
  clock: Clock;
  ids: IdGenerator;
}

export function createInfrastructure(): Infrastructure {
  const config = getConfig();
  return {
    config,
    db: getDatabase(config.databaseUrl),
    clock: new SystemClock(config.timeZone),
    ids: new CryptoIdGenerator(),
  };
}
