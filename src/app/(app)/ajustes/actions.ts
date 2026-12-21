'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { getContainer } from '@/composition-root';
import { WEIGHT_UNITS } from '@/modules/nutrition';
import { MUSCLE_GROUPS } from '@/modules/training';
import { failure, invalidInput, success, type ActionResult } from '../../_lib/action-result';
import { requireUser, setSessionCookie } from '../../_lib/session';
import { uuid } from '../../_lib/zod';
import { foodSchema } from '../_lib/schemas';

const goalsSchema = z.object({
  kcal: z.number().int('Usa números enteros'),
  protein: z.number().int('Usa números enteros'),
  carbs: z.number().int('Usa números enteros'),
  fat: z.number().int('Usa números enteros'),
  weightUnit: z.enum(WEIGHT_UNITS),
});

export async function saveGoalsAction(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = goalsSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  const r = await getContainer().nutrition.setGoals.execute(user.userId, parsed.data);
  if (!r.ok) return failure(r.error);
  revalidatePath('/', 'layout');
  return success();
}

// ── Ejercicios ────────────────────────────────────────────────────────────

const exerciseUpdateSchema = z.object({
  name: z.string().trim().min(1, 'Escribe un nombre').max(100),
  muscleGroup: z.enum(MUSCLE_GROUPS),
});

export async function updateExerciseAction(id: string, input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const exerciseId = uuid.safeParse(id);
  if (!exerciseId.success) return invalidInput(exerciseId.error);
  const parsed = exerciseUpdateSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  const r = await getContainer().training.updateExercise.execute(
    user.userId,
    exerciseId.data,
    parsed.data,
  );
  if (!r.ok) return failure(r.error);
  revalidatePath('/', 'layout');
  return success();
}

export async function deleteExerciseAction(id: string): Promise<ActionResult> {
  const user = await requireUser();
  const exerciseId = uuid.safeParse(id);
  if (!exerciseId.success) return invalidInput(exerciseId.error);
  const r = await getContainer().training.deleteExercise.execute(user.userId, exerciseId.data);
  if (!r.ok) return failure(r.error);
  revalidatePath('/', 'layout');
  return success();
}

// ── Alimentos ─────────────────────────────────────────────────────────────

export async function saveFoodAction(id: string | null, input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = foodSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  const { nutrition } = getContainer();
  let r;
  if (id === null) {
    r = await nutrition.createFood.execute(user.userId, parsed.data);
  } else {
    const foodId = uuid.safeParse(id);
    if (!foodId.success) return invalidInput(foodId.error);
    r = await nutrition.updateFood.execute(user.userId, foodId.data, parsed.data);
  }
  if (!r.ok) return failure(r.error);
  revalidatePath('/', 'layout');
  return success();
}

export async function deleteFoodAction(id: string): Promise<ActionResult> {
  const user = await requireUser();
  const foodId = uuid.safeParse(id);
  if (!foodId.success) return invalidInput(foodId.error);
  const r = await getContainer().nutrition.deleteFood.execute(user.userId, foodId.data);
  if (!r.ok) return failure(r.error);
  revalidatePath('/', 'layout');
  return success();
}

// ── Contraseña ────────────────────────────────────────────────────────────

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Escribe tu contraseña actual').max(200),
  newPassword: z.string().max(200),
});

/** Cambia la contraseña, cierra las demás sesiones y renueva la cookie de este dispositivo. */
export async function changePasswordAction(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = passwordSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  const r = await getContainer().identity.changePassword.execute({
    userId: user.userId,
    ...parsed.data,
  });
  if (!r.ok) return failure(r.error);
  await setSessionCookie(r.value);
  return success();
}
