import { date, index, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { decimal } from '@/shared/infrastructure/database/columns';
import { users } from '@/shared/infrastructure/database/schema';

export const foods = pgTable(
  'foods',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    kcal: decimal('kcal', { precision: 7, scale: 1 }).notNull(),
    protein: decimal('protein', { precision: 7, scale: 2 }).notNull(),
    carbs: decimal('carbs', { precision: 7, scale: 2 }).notNull(),
    fat: decimal('fat', { precision: 7, scale: 2 }).notNull(),
    servingGrams: decimal('serving_grams', { precision: 7, scale: 1 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('foods_user_idx').on(t.userId)],
);

export const foodLogEntries = pgTable(
  'food_log_entries',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    date: date('date', { mode: 'string' }).notNull(),
    meal: text('meal').notNull(),
    foodId: uuid('food_id').references(() => foods.id, { onDelete: 'set null' }),
    name: text('name').notNull(),
    grams: decimal('grams', { precision: 7, scale: 1 }),
    kcal: decimal('kcal', { precision: 8, scale: 1 }).notNull(),
    protein: decimal('protein', { precision: 8, scale: 2 }).notNull(),
    carbs: decimal('carbs', { precision: 8, scale: 2 }).notNull(),
    fat: decimal('fat', { precision: 8, scale: 2 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('food_log_user_date_idx').on(t.userId, t.date), index('food_log_food_idx').on(t.foodId)],
);

export const nutritionGoals = pgTable('nutrition_goals', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  kcal: integer('kcal').notNull(),
  protein: integer('protein').notNull(),
  carbs: integer('carbs').notNull(),
  fat: integer('fat').notNull(),
  weightUnit: text('weight_unit').notNull().default('kg'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});
