import path from 'node:path';
import { runMigrations } from '../src/shared/infrastructure/database/migrate';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('Falta DATABASE_URL');
  process.exit(1);
}

const migrationsFolder = process.env.MIGRATIONS_DIR ?? path.resolve(process.cwd(), 'drizzle');

runMigrations(databaseUrl, migrationsFolder)
  .then(() => {
    console.log(
      JSON.stringify({ level: 'info', message: 'Migraciones aplicadas', migrationsFolder }),
    );
  })
  .catch((error) => {
    console.error('Error al aplicar migraciones', error);
    process.exit(1);
  });
