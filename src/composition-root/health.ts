import { sql } from 'drizzle-orm';
import { getConfig } from '@/shared/infrastructure/config';
import { getDatabase } from '@/shared/infrastructure/database/client';

export async function checkHealth(): Promise<{ status: 'ok' | 'error'; database: 'ok' | 'error' }> {
  try {
    await getDatabase(getConfig().databaseUrl).execute(sql`SELECT 1`);
    return { status: 'ok', database: 'ok' };
  } catch {
    return { status: 'error', database: 'error' };
  }
}
