import type { IdGenerator } from '@/shared/application/ports/IdGenerator';
import type { DomainError } from '@/shared/domain/DomainError';
import { ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import { remapIds, validateBackup, type BackupData } from '../../domain/BackupData';
import type { ImportSummaryDto } from '../dto';
import type { BackupStore } from '../ports/BackupStore';

/** Reemplaza todos los datos del usuario por los del respaldo, con ids nuevos. */
export class ImportData {
  constructor(private readonly deps: { store: BackupStore; ids: IdGenerator }) {}

  async execute(userId: UserId, data: BackupData): Promise<Result<ImportSummaryDto, DomainError>> {
    const valid = validateBackup(data);
    if (!valid.ok) return valid;
    await this.deps.store.replace(
      userId,
      remapIds(valid.value, () => this.deps.ids.next()),
    );
    return ok({
      exercises: data.exercises.length,
      workouts: data.workouts.length,
      routines: data.routines.length,
      foods: data.foods.length,
      foodLog: data.foodLog.length,
      bodyWeight: data.bodyWeight.length,
    });
  }
}
