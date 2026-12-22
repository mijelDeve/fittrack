import { sql } from 'drizzle-orm';
import { bigserial, date, index, integer, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { decimal } from '@/shared/infrastructure/database/columns';
import { users } from '@/shared/infrastructure/database/schema';

export const exercises = pgTable(
  'exercises',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    nameKey: text('name_key').notNull(),
    muscleGroup: text('muscle_group').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('exercises_user_name_key_uq').on(t.userId, t.nameKey)],
);

export const workouts = pgTable(
  'workouts',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    date: date('date', { mode: 'string' }).notNull(),
    name: text('name'),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => sql`now()`),
  },
  (t) => [index('workouts_user_date_idx').on(t.userId, t.date)],
);

export const workoutSets = pgTable(
  'workout_sets',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    workoutId: uuid('workout_id')
      .notNull()
      .references(() => workouts.id, { onDelete: 'cascade' }),
    exerciseId: uuid('exercise_id')
      .notNull()
      .references(() => exercises.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    reps: integer('reps').notNull(),
    weight: decimal('weight', { precision: 7, scale: 2 }).notNull(),
    rpe: decimal('rpe', { precision: 3, scale: 1 }),
  },
  (t) => [
    index('workout_sets_workout_idx').on(t.workoutId, t.position),
    index('workout_sets_user_exercise_idx').on(t.userId, t.exerciseId),
  ],
);

export const routines = pgTable(
  'routines',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => sql`now()`),
  },
  (t) => [index('routines_user_idx').on(t.userId)],
);

export const routineExercises = pgTable(
  'routine_exercises',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    routineId: uuid('routine_id')
      .notNull()
      .references(() => routines.id, { onDelete: 'cascade' }),
    // Si se borra el ejercicio, desaparece de la rutina (la rutina se conserva)
    exerciseId: uuid('exercise_id')
      .notNull()
      .references(() => exercises.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    sets: integer('sets').notNull(),
    repsMin: integer('reps_min'),
    repsMax: integer('reps_max'),
  },
  (t) => [
    index('routine_exercises_routine_idx').on(t.routineId, t.position),
    index('routine_exercises_exercise_idx').on(t.exerciseId),
  ],
);
