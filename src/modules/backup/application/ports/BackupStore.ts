import type { UserId } from '@/shared/domain/UserId';
import type { BackupData } from '../../domain/BackupData';

export interface BackupStore {
  /** Lee todos los datos del usuario. */
  read(userId: UserId): Promise<BackupData>;
  /** Borra los datos del usuario y escribe los del respaldo, todo en una transacción. */
  replace(userId: UserId, data: BackupData): Promise<void>;
}
