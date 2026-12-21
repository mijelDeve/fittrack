import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';

/** Aplica las migraciones pendientes (idempotente). Reintenta mientras Postgres arranca. */
export async function runMigrations(databaseUrl: string, migrationsFolder: string, retries = 30) {
  for (let attempt = 1; ; attempt++) {
    const pool = new Pool({ connectionString: databaseUrl, max: 1 });
    try {
      await migrate(drizzle(pool), { migrationsFolder });
      return;
    } catch (error) {
      const code = (error as { code?: string }).code;
      const transient = code === 'ECONNREFUSED' || code === '57P03' || code === 'ENOTFOUND';
      if (!transient || attempt >= retries) throw error;
      await new Promise((r) => setTimeout(r, 1000));
    } finally {
      await pool.end();
    }
  }
}
