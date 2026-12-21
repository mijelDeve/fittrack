import { and, desc, eq, gte, lte } from 'drizzle-orm';
import { DateOnly } from '@/shared/domain/DateOnly';
import type { UserId } from '@/shared/domain/UserId';
import type { Database } from '@/shared/infrastructure/database/client';
import { BodyWeightEntry } from '../../../domain/BodyWeightEntry';
import type { BodyWeightRepository } from '../../../application/ports/BodyWeightRepository';
import { bodyWeightEntries as t } from './schema';

export class DrizzleBodyWeightRepository implements BodyWeightRepository {
  constructor(private readonly db: Database) {}

  async upsert(entry: BodyWeightEntry) {
    await this.db
      .insert(t)
      .values({ userId: entry.userId, date: entry.date.value, weight: entry.weight })
      .onConflictDoUpdate({ target: [t.userId, t.date], set: { weight: entry.weight, updatedAt: new Date() } });
  }

  async list(userId: UserId, range: { from?: DateOnly; to?: DateOnly; limit?: number }) {
    const conditions = [eq(t.userId, userId)];
    if (range.from) conditions.push(gte(t.date, range.from.value));
    if (range.to) conditions.push(lte(t.date, range.to.value));
    const query = this.db
      .select()
      .from(t)
      .where(and(...conditions))
      .orderBy(desc(t.date));
    const rows = range.limit ? await query.limit(range.limit) : await query;
    return rows.map((r) => BodyWeightEntry.restore({ userId, date: DateOnly.unsafe(r.date), weight: r.weight }));
  }

  async delete(userId: UserId, date: DateOnly) {
    const rows = await this.db
      .delete(t)
      .where(and(eq(t.userId, userId), eq(t.date, date.value)))
      .returning({ date: t.date });
    return rows.length > 0;
  }
}
