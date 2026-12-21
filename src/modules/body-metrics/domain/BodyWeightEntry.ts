import type { DateOnly } from '@/shared/domain/DateOnly';
import { DomainError } from '@/shared/domain/DomainError';
import { round } from '@/shared/domain/numbers';
import { err, ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';

export const MIN_BODY_WEIGHT = 20;
export const MAX_BODY_WEIGHT = 700;

/** Peso corporal de un día. Hay como mucho uno por usuario y fecha. */
export class BodyWeightEntry {
  private constructor(
    readonly userId: UserId,
    readonly date: DateOnly,
    readonly weight: number,
  ) {}

  static record(props: {
    userId: UserId;
    date: DateOnly;
    weight: number;
  }): Result<BodyWeightEntry, DomainError> {
    const w = props.weight;
    if (!Number.isFinite(w) || w < MIN_BODY_WEIGHT || w > MAX_BODY_WEIGHT) {
      return err(
        DomainError.validation(
          `El peso debe estar entre ${MIN_BODY_WEIGHT} y ${MAX_BODY_WEIGHT}`,
          'weight',
        ),
      );
    }
    return ok(new BodyWeightEntry(props.userId, props.date, round(w, 2)));
  }

  static restore(props: { userId: UserId; date: DateOnly; weight: number }) {
    return new BodyWeightEntry(props.userId, props.date, props.weight);
  }
}
