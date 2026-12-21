import { sql } from 'drizzle-orm';
import { createDatabase, type Database } from '../database/client';

export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://fittrack:fittrack@localhost:5472/fittrack_test';

let instance: { db: Database; close: () => Promise<void> } | undefined;

export function getTestDb(): Database {
  instance ??= createDatabase(TEST_DATABASE_URL);
  return instance.db;
}

export async function closeTestDb() {
  await instance?.close();
  instance = undefined;
}

/** Vacía todas las tablas de la app (users arrastra el resto en cascada). */
export async function resetTestDb() {
  await getTestDb().execute(sql`TRUNCATE TABLE users CASCADE`);
}

export async function insertTestUser(id: string, username = `u_${id.slice(-6)}`) {
  await getTestDb().execute(
    sql`INSERT INTO users (id, username, password_hash) VALUES (${id}, ${username}, 'x')`,
  );
}
