import path from 'node:path';
import { Client } from 'pg';
import { runMigrations } from '../database/migrate';
import { TEST_DATABASE_URL } from './database';

/** Crea la base de datos de tests si no existe y aplica las migraciones. */
export default async function setup() {
  const url = new URL(TEST_DATABASE_URL);
  const dbName = url.pathname.slice(1);
  const adminUrl = new URL(TEST_DATABASE_URL);
  adminUrl.pathname = '/postgres';
  const admin = new Client({ connectionString: adminUrl.toString() });
  await admin.connect();
  const exists = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
  if (exists.rowCount === 0) await admin.query(`CREATE DATABASE "${dbName}"`);
  await admin.end();
  await runMigrations(TEST_DATABASE_URL, path.resolve(process.cwd(), 'drizzle'), 3);
}
