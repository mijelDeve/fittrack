/**
 * Servidor para los tests e2e: recrea una base de datos vacía, aplica las migraciones
 * y arranca el build standalone (requiere `npm run build` antes).
 */
import { spawn } from 'node:child_process';
import { cpSync, existsSync } from 'node:fs';
import path from 'node:path';
import { Client } from 'pg';
import { runMigrations } from '../src/shared/infrastructure/database/migrate';

const databaseUrl = process.env.DATABASE_URL!;
const root = process.cwd();
const standalone = path.join(root, '.next', 'standalone');

async function recreateDatabase() {
  const url = new URL(databaseUrl);
  const dbName = url.pathname.slice(1);
  if (!dbName.includes('e2e'))
    throw new Error('Por seguridad, la base de datos de e2e debe contener "e2e" en el nombre');
  url.pathname = '/postgres';
  const admin = new Client({ connectionString: url.toString() });
  await admin.connect();
  await admin.query(`DROP DATABASE IF EXISTS "${dbName}" WITH (FORCE)`);
  await admin.query(`CREATE DATABASE "${dbName}"`);
  await admin.end();
}

async function main() {
  if (!existsSync(path.join(standalone, 'server.js')))
    throw new Error('Ejecuta `npm run build` antes de los e2e');
  await recreateDatabase();
  await runMigrations(databaseUrl, path.join(root, 'drizzle'), 3);
  cpSync(path.join(root, '.next', 'static'), path.join(standalone, '.next', 'static'), {
    recursive: true,
  });
  cpSync(path.join(root, 'public'), path.join(standalone, 'public'), { recursive: true });
  const server = spawn(process.execPath, [path.join(standalone, 'server.js')], {
    stdio: 'inherit',
    env: process.env,
  });
  const stop = () => server.kill();
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
  server.on('exit', (code) => process.exit(code ?? 0));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
