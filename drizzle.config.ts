import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'postgresql',
  out: './drizzle',
  schema: [
    './src/shared/infrastructure/database/schema.ts',
    './src/modules/*/infrastructure/persistence/drizzle/schema.ts',
  ],
  dbCredentials: {
    url: process.env.DATABASE_URL ?? 'postgres://fittrack:fittrack@localhost:5472/fittrack',
  },
  strict: true,
});
