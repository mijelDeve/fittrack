export type DomainErrorCode =
  'VALIDATION' | 'NOT_FOUND' | 'CONFLICT' | 'UNAUTHORIZED' | 'FORBIDDEN' | 'RATE_LIMITED';

/** Error esperado de negocio. Los casos de uso lo devuelven dentro de un Result, no lo lanzan. */
export class DomainError {
  constructor(
    readonly code: DomainErrorCode,
    readonly message: string,
    readonly field?: string,
  ) {}

  static validation(message: string, field?: string) {
    return new DomainError('VALIDATION', message, field);
  }
  static notFound(message = 'No encontrado') {
    return new DomainError('NOT_FOUND', message);
  }
  static conflict(message: string, field?: string) {
    return new DomainError('CONFLICT', message, field);
  }
  static unauthorized(message = 'No autorizado') {
    return new DomainError('UNAUTHORIZED', message);
  }
  static forbidden(message = 'Operación no permitida') {
    return new DomainError('FORBIDDEN', message);
  }
  static rateLimited(message: string) {
    return new DomainError('RATE_LIMITED', message);
  }
}
