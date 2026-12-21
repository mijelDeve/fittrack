'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getContainer } from '@/composition-root';
import { MUSCLE_GROUPS, type ExerciseDto, type ExerciseHistoryDto } from '@/modules/training';
import { failure, invalidInput, success, type ActionResult } from '../../_lib/action-result';
import { requireUser } from '../../_lib/session';
import { dateString, uuid } from '../../_lib/zod';

const workoutSchema = z.object({
  date: dateString,
  name: z.string().max(200).nullish(),
  notes: z.string().max(5000).nullish(),
  exercises: z
    .array(
      z.object({
        exerciseId: uuid,
        sets: z
          .array(
            z.object({
              reps: z.number().int('Las repeticiones deben ser enteras'),
              weight: z.number(),
              rpe: z.number().nullish(),
            }),
          )
          .min(1, 'Cada ejercicio necesita al menos una serie'),
      }),
    )
    .max(50),
});

export async function saveWorkoutAction(
  input: unknown,
  workoutId?: string,
): Promise<ActionResult<{ id: string }>> {
  const user = await requireUser();
  const parsed = workoutSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  const { training } = getContainer();
  const result = workoutId
    ? await training.updateWorkout.execute(user.userId, uuid.parse(workoutId), parsed.data)
    : await training.logWorkout.execute(user.userId, parsed.data);
  if (!result.ok) return failure(result.error);
  revalidatePath('/', 'layout');
  return success(result.value);
}

export async function deleteWorkoutAction(workoutId: string): Promise<ActionResult> {
  const user = await requireUser();
  const id = uuid.safeParse(workoutId);
  if (!id.success) return invalidInput(id.error);
  const result = await getContainer().training.deleteWorkout.execute(user.userId, id.data);
  if (!result.ok) return failure(result.error);
  revalidatePath('/', 'layout');
  return success();
}

export async function repeatWorkoutAction(workoutId: string): Promise<ActionResult> {
  const user = await requireUser();
  const id = uuid.safeParse(workoutId);
  if (!id.success) return invalidInput(id.error);
  const result = await getContainer().training.repeatWorkout.execute(user.userId, id.data);
  if (!result.ok) return failure(result.error);
  revalidatePath('/', 'layout');
  redirect(`/entrenos/${result.value.id}?repetido=1`);
}

const exerciseSchema = z.object({
  name: z.string().trim().min(1, 'Escribe un nombre').max(100),
  muscleGroup: z.enum(MUSCLE_GROUPS),
});

export async function createExerciseAction(input: unknown): Promise<ActionResult<ExerciseDto>> {
  const user = await requireUser();
  const parsed = exerciseSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  const result = await getContainer().training.createExercise.execute(user.userId, parsed.data);
  if (!result.ok) return failure(result.error);
  return success(result.value);
}

export async function exerciseHistoryAction(
  exerciseIds: unknown,
  excludeWorkoutId?: string,
): Promise<ActionResult<Record<string, ExerciseHistoryDto>>> {
  const user = await requireUser();
  const ids = z.array(uuid).max(100).safeParse(exerciseIds);
  if (!ids.success) return invalidInput(ids.error);
  const exclude = excludeWorkoutId ? uuid.parse(excludeWorkoutId) : undefined;
  return success(
    await getContainer().training.getExerciseHistory.execute(user.userId, ids.data, exclude),
  );
}
