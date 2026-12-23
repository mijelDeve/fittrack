import { z } from 'zod';
import { BACKUP_FORMAT, BACKUP_VERSION } from '@/modules/backup';
import {
  ACTIVITY_LEVELS,
  ENERGY_GOALS,
  MAX_HEIGHT_CM,
  MIN_HEIGHT_CM,
  SEXES,
} from '@/modules/body-metrics';
import { MEALS, WEIGHT_UNITS } from '@/modules/nutrition';
import { MUSCLE_GROUPS } from '@/modules/training';

/** Tamaño máximo del archivo de respaldo. */
export const MAX_BACKUP_BYTES = 20 * 1024 * 1024;

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha no válida');
const id = z.string().min(1).max(64);
const name = z.string().trim().min(1).max(120);
const amount = z.number().min(0).max(100_000);

/** Validación en el borde de un respaldo importado (rangos iguales a los del dominio). */
export const backupSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  version: z.literal(BACKUP_VERSION),
  exportedAt: z.string().optional(),
  goals: z
    .object({
      kcal: z.number().int().min(500).max(10_000),
      protein: z.number().int().min(0).max(1000),
      carbs: z.number().int().min(0).max(1000),
      fat: z.number().int().min(0).max(1000),
      weightUnit: z.enum(WEIGHT_UNITS),
    })
    .nullable(),
  exercises: z.array(z.object({ id, name, muscleGroup: z.enum(MUSCLE_GROUPS) })).max(5000),
  workouts: z
    .array(
      z.object({
        id,
        date,
        name: z.string().max(120).nullable(),
        notes: z.string().max(2000).nullable(),
        sets: z
          .array(
            z.object({
              exerciseId: id,
              reps: z.number().int().min(0).max(1000),
              weight: z.number().min(0).max(2000),
              rpe: z.number().min(0).max(10).nullable(),
            }),
          )
          .max(300),
      }),
    )
    .max(20_000),
  // Opcional: los respaldos anteriores a las rutinas no las incluyen
  routines: z
    .array(
      z.object({
        id,
        name: z.string().trim().min(1).max(60),
        notes: z.string().max(2000).nullable(),
        exercises: z
          .array(
            z.object({
              exerciseId: id,
              sets: z.number().int().min(1).max(20),
              repsMin: z.number().int().min(1).max(1000).nullable(),
              repsMax: z.number().int().min(1).max(1000).nullable(),
            }),
          )
          .max(30),
      }),
    )
    .max(1000)
    .default([]),
  foods: z
    .array(
      z.object({
        id,
        name,
        kcal: z.number().min(0).max(900),
        protein: z.number().min(0).max(100),
        carbs: z.number().min(0).max(100),
        fat: z.number().min(0).max(100),
        servingGrams: z.number().positive().max(5000),
      }),
    )
    .max(10_000),
  foodLog: z
    .array(
      z.object({
        date,
        meal: z.enum(MEALS),
        foodId: id.nullable(),
        name,
        grams: z.number().positive().max(5000).nullable(),
        kcal: amount,
        protein: amount,
        carbs: amount,
        fat: amount,
      }),
    )
    .max(200_000),
  bodyWeight: z.array(z.object({ date, weight: z.number().min(20).max(700) })).max(50_000),
  energyProfile: z
    .object({
      sex: z.enum(SEXES),
      birthDate: date,
      heightCm: z.number().min(MIN_HEIGHT_CM).max(MAX_HEIGHT_CM),
      activityLevel: z.enum(ACTIVITY_LEVELS),
      goal: z.enum(ENERGY_GOALS),
    })
    .nullish(),
});
