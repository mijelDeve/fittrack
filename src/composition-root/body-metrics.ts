import {
  DeleteBodyWeight,
  GetEnergyOverview,
  ListBodyWeight,
  RecordBodyWeight,
  SaveEnergyProfile,
} from '@/modules/body-metrics/application/use-cases';
import { DrizzleBodyWeightRepository } from '@/modules/body-metrics/infrastructure/persistence/drizzle/DrizzleBodyWeightRepository';
import { DrizzleEnergyProfileRepository } from '@/modules/body-metrics/infrastructure/persistence/drizzle/DrizzleEnergyProfileRepository';
import type { Infrastructure } from './infrastructure';

export function createBodyMetricsModule({ db, clock }: Infrastructure) {
  const weights = new DrizzleBodyWeightRepository(db);
  const profiles = new DrizzleEnergyProfileRepository(db);
  return {
    recordBodyWeight: new RecordBodyWeight({ weights }),
    listBodyWeight: new ListBodyWeight({ weights }),
    deleteBodyWeight: new DeleteBodyWeight({ weights }),
    getEnergyOverview: new GetEnergyOverview({ profiles, weights, clock }),
    saveEnergyProfile: new SaveEnergyProfile({ profiles, clock }),
  };
}
