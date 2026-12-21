import type { Clock } from '@/shared/application/ports/Clock';
import type { UserId } from '@/shared/domain/UserId';
import { BACKUP_FORMAT, BACKUP_VERSION, type BackupDocument } from '../../domain/BackupData';
import type { BackupStore } from '../ports/BackupStore';

export class ExportData {
  constructor(private readonly deps: { store: BackupStore; clock: Clock }) {}

  async execute(userId: UserId): Promise<BackupDocument> {
    const data = await this.deps.store.read(userId);
    return {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt: this.deps.clock.now().toISOString(),
      ...data,
    };
  }
}
