'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { getContainer } from '@/composition-root';
import { WEIGHT_UNITS } from '@/modules/nutrition';
import { failure, invalidInput, success, type ActionResult } from '../../_lib/action-result';
import { requireUser } from '../../_lib/session';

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
