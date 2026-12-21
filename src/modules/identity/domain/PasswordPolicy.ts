import { DomainError } from '@/shared/domain/DomainError';
import { err, ok, type Result } from '@/shared/domain/Result';

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

export function validatePassword(raw: string, field = 'password'): Result<string, DomainError> {
  if (raw.length < PASSWORD_MIN_LENGTH) {
    return err(
      DomainError.validation(
        `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres`,
        field,
      ),
    );
  }
  if (raw.length > PASSWORD_MAX_LENGTH) {
    return err(DomainError.validation('La contraseña es demasiado larga', field));
  }
  return ok(raw);
}
