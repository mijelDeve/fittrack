import { eq } from 'drizzle-orm';
import { DateOnly } from '@/shared/domain/DateOnly';
import type { UserId } from '@/shared/domain/UserId';
import type { Database } from '@/shared/infrastructure/database/client';
import {
  EnergyProfile,
  type ActivityLevel,
  type EnergyGoal,
  type Sex,
} from '../../../domain/EnergyProfile';
import type { EnergyProfileRepository } from '../../../application/ports/EnergyProfileRepository';
import { energyProfiles as t } from './schema';

export class DrizzleEnergyProfileRepository implements EnergyProfileRepository {
  constructor(private readonly db: Database) {}

  async get(userId: UserId) {
    const [row] = await this.db.select().from(t).where(eq(t.userId, userId));
    return row
      ? EnergyProfile.restore({
          userId,
          sex: row.sex as Sex,
          birthDate: DateOnly.unsafe(row.birthDate),
          heightCm: row.heightCm,
          activityLevel: row.activityLevel as ActivityLevel,
          goal: row.goal as EnergyGoal,
        })
      : null;
  }

  async save(profile: EnergyProfile) {
    const { userId, birthDate, ...rest } = profile.props;
    const values = { ...rest, birthDate: birthDate.value, updatedAt: new Date() };
    await this.db
      .insert(t)
      .values({ userId, ...values })
      .onConflictDoUpdate({ target: t.userId, set: values });
  }
}
