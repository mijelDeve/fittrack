import { date, pgTable, primaryKey, timestamp, uuid } from 'drizzle-orm/pg-core';
import { decimal } from '@/shared/infrastructure/database/columns';
import { users } from '@/shared/infrastructure/database/schema';

export const bodyWeightEntries = pgTable(
  'body_weight_entries',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    date: date('date', { mode: 'string' }).notNull(),
    weight: decimal('weight', { precision: 6, scale: 2 }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.date] })],
);
