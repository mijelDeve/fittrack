import { z } from 'zod';

/** Número que acepta coma decimal ("82,5") y cadenas vacías como undefined. */
export const decimalString = z.union([z.string(), z.number()]).transform((v, ctx) => {
  if (typeof v === 'number') return v;
  const s = v.trim().replace(',', '.');
  if (s === '') return undefined;
  const n = Number(s);
  if (!Number.isFinite(n)) {
    ctx.addIssue({ code: 'custom', message: 'Número inválido' });
    return z.NEVER;
  }
  return n;
});

export const requiredDecimal = decimalString.refine((v): v is number => v !== undefined, {
  message: 'Obligatorio',
});

export const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha inválida');

export const uuid = z.string().uuid('Identificador inválido');
