import { ExportData, ImportData } from '@/modules/backup/application/use-cases';
import { SqlBackupStore } from '@/modules/backup/infrastructure/SqlBackupStore';
import type { Infrastructure } from './infrastructure';

export function createBackupModule({ db, ids, clock }: Infrastructure) {
  const store = new SqlBackupStore(db);
  return {
    exportData: new ExportData({ store, clock }),
    importData: new ImportData({ store, ids }),
  };
}
