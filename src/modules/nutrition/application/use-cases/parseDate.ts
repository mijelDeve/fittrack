import { DateOnly } from '@/shared/domain/DateOnly';
import { DomainError } from '@/shared/domain/DomainError';
import { err, type Result } from '@/shared/domain/Result';
import { isMeal, type Meal } from '../../domain/Meal';

export function parseDate(value: string) {
  return DateOnly.parse(value);
}

export function parseMeal(value: string): Result<Meal, DomainError> {
  return isMeal(value)
    ? { ok: true, value }
    : err(DomainError.validation('Comida inválida', 'meal'));
}
