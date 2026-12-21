import type { IdGenerator } from '@/shared/application/ports/IdGenerator';
import { DomainError } from '@/shared/domain/DomainError';
import { err, ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import type { Meal } from '../../domain/Meal';
import type { FoodLogRepository } from '../ports/FoodLogRepository';
import { parseDate, parseMeal } from './parseDate';

export interface CopyDayInput {
  from: string;
  to: string;
  /** Si se indica, solo se copia esa comida. */
  meal?: string;
}

/** Copia las entradas de un día (o de una comida) a otro día. */
export class CopyDay {
  constructor(private readonly deps: { log: FoodLogRepository; ids: IdGenerator }) {}

  async execute(
    userId: UserId,
    input: CopyDayInput,
  ): Promise<Result<{ copied: number }, DomainError>> {
    const from = parseDate(input.from);
    if (!from.ok) return from;
    const to = parseDate(input.to);
    if (!to.ok) return to;
    if (from.value.equals(to.value))
      return err(DomainError.validation('Elige un día distinto', 'to'));
    let meal: Meal | undefined;
    if (input.meal !== undefined) {
      const parsed = parseMeal(input.meal);
      if (!parsed.ok) return parsed;
      meal = parsed.value;
    }
    const source = (await this.deps.log.listByDate(userId, from.value)).filter(
      (e) => !meal || e.meal === meal,
    );
    if (source.length === 0)
      return err(
        DomainError.notFound(
          meal ? 'No hay nada en esa comida para copiar' : 'Ese día no tiene entradas',
        ),
      );
    await this.deps.log.saveMany(source.map((e) => e.copyTo(this.deps.ids.next(), to.value)));
    return ok({ copied: source.length });
  }
}
