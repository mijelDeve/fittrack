import {
  DeleteBodyWeight,
  ListBodyWeight,
  RecordBodyWeight,
} from '@/modules/body-metrics/application/use-cases';
import { DrizzleBodyWeightRepository } from '@/modules/body-metrics/infrastructure/persistence/drizzle/DrizzleBodyWeightRepository';
import type { Infrastructure } from './infrastructure';

export function createBodyMetricsModule({ db }: Infrastructure) {
  const weights = new DrizzleBodyWeightRepository(db);
  return {
    recordBodyWeight: new RecordBodyWeight({ weights }),
    listBodyWeight: new ListBodyWeight({ weights }),
    deleteBodyWeight: new DeleteBodyWeight({ weights }),
  };
}
