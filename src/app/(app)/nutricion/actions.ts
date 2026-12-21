'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { getContainer } from '@/composition-root';
import type { FoodDto } from '@/modules/nutrition';
import { failure, invalidInput, success, type ActionResult } from '../../_lib/action-result';
import { requireUser } from '../../_lib/session';
import { dateString, uuid } from '../../_lib/zod';
import {
  foodSchema,
  gramsSchema as grams,
  macrosSchema,
  mealSchema as meal,
} from '../_lib/schemas';

function done() {
  revalidatePath('/', 'layout');
}

export async function logFoodAction(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = z.object({ date: dateString, meal, foodId: uuid, grams }).safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  const r = await getContainer().nutrition.logFood.execute(user.userId, parsed.data);
  if (!r.ok) return failure(r.error);
  done();
  return success();
}

export async function quickAddAction(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = z
    .object({ date: dateString, meal, name: z.string().max(120).nullish(), macros: macrosSchema })
    .safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  const r = await getContainer().nutrition.quickAddEntry.execute(user.userId, parsed.data);
  if (!r.ok) return failure(r.error);
  done();
  return success();
}

export async function createFoodAndLogAction(input: unknown): Promise<ActionResult<FoodDto>> {
  const user = await requireUser();
  const parsed = z.object({ date: dateString, meal, grams, food: foodSchema }).safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  const r = await getContainer().nutrition.createFoodAndLog.execute(user.userId, parsed.data);
  if (!r.ok) return failure(r.error);
  done();
  return success(r.value.food);
}

export async function editEntryAction(id: string, input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const entryId = uuid.safeParse(id);
  if (!entryId.success) return invalidInput(entryId.error);
  const parsed = z
    .union([z.object({ grams }), z.object({ macros: macrosSchema })])
    .safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  const r = await getContainer().nutrition.editEntry.execute(
    user.userId,
    entryId.data,
    parsed.data,
  );
  if (!r.ok) return failure(r.error);
  done();
  return success();
}

export async function deleteEntryAction(id: string): Promise<ActionResult> {
  const user = await requireUser();
  const entryId = uuid.safeParse(id);
  if (!entryId.success) return invalidInput(entryId.error);
  const r = await getContainer().nutrition.deleteEntry.execute(user.userId, entryId.data);
  if (!r.ok) return failure(r.error);
  done();
  return success();
}

export async function copyDayAction(input: unknown): Promise<ActionResult<{ copied: number }>> {
  const user = await requireUser();
  const parsed = z
    .object({ from: dateString, to: dateString, meal: meal.optional() })
    .safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  const r = await getContainer().nutrition.copyDay.execute(user.userId, parsed.data);
  if (!r.ok) return failure(r.error);
  done();
  return success(r.value);
}
