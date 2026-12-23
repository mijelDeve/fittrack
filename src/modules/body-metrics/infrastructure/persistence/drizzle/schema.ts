import { date, pgTable, primaryKey, text, timestamp, uuid } from 'drizzle-orm/pg-core';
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

/** Datos para estimar el gasto calórico (uno por usuario). */
export const energyProfiles = pgTable('energy_profiles', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  sex: text('sex').notNull(),
  birthDate: date('birth_date', { mode: 'string' }).notNull(),
  heightCm: decimal('height_cm', { precision: 4, scale: 1 }).notNull(),
  activityLevel: text('activity_level').notNull(),
  goal: text('goal').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});
