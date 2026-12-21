import { DomainError } from '@/shared/domain/DomainError';
import { err, ok, type Result } from '@/shared/domain/Result';

const PATTERN = /^[a-z0-9._-]{3,32}$/;

/** Nombre de usuario normalizado en minúsculas. */
export class Username {
  private constructor(readonly value: string) {}

  static create(raw: string): Result<Username, DomainError> {
    const value = raw.trim().toLowerCase();
    if (!PATTERN.test(value)) {
      return err(
        DomainError.validation(
          'El usuario debe tener entre 3 y 32 caracteres: letras, números, punto, guion o guion bajo',
          'username',
        ),
      );
    }
    return ok(new Username(value));
  }
}
