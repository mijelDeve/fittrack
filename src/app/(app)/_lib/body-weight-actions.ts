'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { getContainer } from '@/composition-root';
import { failure, invalidInput, success, type ActionResult } from '../../_lib/action-result';
import { requireUser } from '../../_lib/session';
import { dateString } from '../../_lib/zod';

export async function recordBodyWeightAction(
  input: unknown,
): Promise<ActionResult<{ date: string; weight: number }>> {
  const user = await requireUser();
  const parsed = z.object({ date: dateString, weight: z.number() }).safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  const r = await getContainer().bodyMetrics.recordBodyWeight.execute(user.userId, parsed.data);
  if (!r.ok) return failure(r.error);
  revalidatePath('/', 'layout');
  return success(r.value);
}

export async function deleteBodyWeightAction(date: string): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = dateString.safeParse(date);
  if (!parsed.success) return invalidInput(parsed.error);
  const r = await getContainer().bodyMetrics.deleteBodyWeight.execute(user.userId, parsed.data);
  if (!r.ok) return failure(r.error);
  revalidatePath('/', 'layout');
  return success();
}
