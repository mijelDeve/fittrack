import { DomainError } from '@/shared/domain/DomainError';
import { round } from '@/shared/domain/numbers';
import { err, ok, type Result } from '@/shared/domain/Result';

export const MAX_REPS = 1000;
export const MAX_WEIGHT = 2000;

/** Repeticiones: entero ≥ 0. */
export function createReps(value: number): Result<number, DomainError> {
  if (!Number.isInteger(value) || value < 0) {
    return err(
      DomainError.validation('Las repeticiones deben ser un entero mayor o igual que 0', 'reps'),
    );
  }
  if (value > MAX_REPS) return err(DomainError.validation('Demasiadas repeticiones', 'reps'));
  return ok(value);
}

/** Peso de la serie: ≥ 0, con hasta 2 decimales. */
export function createWeight(value: number): Result<number, DomainError> {
  if (!Number.isFinite(value) || value < 0) {
    return err(DomainError.validation('El peso debe ser mayor o igual que 0', 'weight'));
  }
  if (value > MAX_WEIGHT) return err(DomainError.validation('Peso fuera de rango', 'weight'));
  return ok(round(value, 2));
}

/** RPE opcional entre 0 y 10 (admite medios puntos). */
export function createRpe(value: number | null | undefined): Result<number | null, DomainError> {
  if (value === null || value === undefined) return ok(null);
  if (!Number.isFinite(value) || value < 0 || value > 10) {
    return err(DomainError.validation('El RPE debe estar entre 0 y 10', 'rpe'));
  }
  return ok(round(value, 1));
}
