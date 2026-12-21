import type { z } from 'zod';
import type { AppError } from '@/composition-root';

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string; field?: string; fieldErrors?: Record<string, string> };

export function success(): ActionResult<undefined>;
export function success<T>(data: T): ActionResult<T>;
export function success<T>(data?: T): ActionResult<T | undefined> {
  return { ok: true, data };
}

export function failure(error: AppError | string): { ok: false; error: string; field?: string } {
  if (typeof error === 'string') return { ok: false, error };
  return { ok: false, error: error.message, field: error.field };
}

/** Convierte un ZodError en un resultado de acción con errores por campo. */
export function invalidInput(error: z.ZodError): {
  ok: false;
  error: string;
  fieldErrors: Record<string, string>;
} {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_';
    fieldErrors[key] ??= issue.message;
  }
  return { ok: false, error: error.issues[0]?.message ?? 'Datos inválidos', fieldErrors };
}
