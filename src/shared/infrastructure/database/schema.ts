import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

/**
 * Tabla de usuarios. Vive en el shared kernel porque todos los módulos
 * referencian `users.id` (cada dato pertenece a un usuario).
 */
export const users = pgTable('users', {
  id: uuid('id').primaryKey(),
  username: text('username').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
