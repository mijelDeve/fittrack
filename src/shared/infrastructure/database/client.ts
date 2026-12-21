import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

export type Database = NodePgDatabase;

const globalForDb = globalThis as unknown as { __fittrackPool?: Pool; __fittrackDb?: Database };

/** Una sola conexión (pool) por proceso, también entre recargas de desarrollo. */
export function getDatabase(databaseUrl: string): Database {
  if (!globalForDb.__fittrackDb) {
    globalForDb.__fittrackPool = new Pool({ connectionString: databaseUrl, max: 10 });
    globalForDb.__fittrackDb = drizzle(globalForDb.__fittrackPool);
  }
  return globalForDb.__fittrackDb;
}

export function createDatabase(databaseUrl: string): { db: Database; close: () => Promise<void> } {
  const pool = new Pool({ connectionString: databaseUrl, max: 5 });
  return { db: drizzle(pool), close: () => pool.end() };
}
