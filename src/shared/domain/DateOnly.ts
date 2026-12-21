import { DomainError } from './DomainError';
import { err, ok, type Result } from './Result';

const PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

/**
 * Fecha local sin hora (AAAA-MM-DD). Se opera internamente como medianoche UTC,
 * así nunca hay desfases por zona horaria.
 */
export class DateOnly {
  private constructor(readonly value: string) {}

  static parse(input: string): Result<DateOnly, DomainError> {
    const m = PATTERN.exec(input);
    if (!m) return err(DomainError.validation('Fecha inválida (AAAA-MM-DD)', 'date'));
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
    const date = new Date(Date.UTC(y, mo - 1, d));
    if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) {
      return err(DomainError.validation('Fecha inexistente', 'date'));
    }
    if (y < 1900 || y > 2200) return err(DomainError.validation('Año fuera de rango', 'date'));
    return ok(new DateOnly(input));
  }

  /** Para valores que ya vienen validados (p. ej. de la base de datos). */
  static unsafe(input: string): DateOnly {
    const r = DateOnly.parse(input);
    if (!r.ok) throw new Error(`DateOnly inválida: ${input}`);
    return r.value;
  }

  private static fromUtcMs(ms: number): DateOnly {
    return new DateOnly(new Date(ms).toISOString().slice(0, 10));
  }

  private toUtcMs(): number {
    return Date.parse(`${this.value}T00:00:00Z`);
  }

  addDays(days: number): DateOnly {
    return DateOnly.fromUtcMs(this.toUtcMs() + days * MS_PER_DAY);
  }

  /** Días desde `other` hasta esta fecha (positivo si esta es posterior). */
  daysSince(other: DateOnly): number {
    return Math.round((this.toUtcMs() - other.toUtcMs()) / MS_PER_DAY);
  }

  /** 0 = lunes … 6 = domingo */
  weekday(): number {
    return (new Date(this.toUtcMs()).getUTCDay() + 6) % 7;
  }

  startOfWeek(): DateOnly {
    return this.addDays(-this.weekday());
  }

  compare(other: DateOnly): number {
    return this.value < other.value ? -1 : this.value > other.value ? 1 : 0;
  }

  equals(other: DateOnly): boolean {
    return this.value === other.value;
  }

  isAfter(other: DateOnly): boolean {
    return this.value > other.value;
  }

  toString(): string {
    return this.value;
  }
}
