import type { DateOnly } from '@/shared/domain/DateOnly';
import type { UserId } from '@/shared/domain/UserId';
import type { BodyWeightEntry } from '../../../domain/BodyWeightEntry';
import type { BodyWeightRepository } from '../../../application/ports/BodyWeightRepository';

export class InMemoryBodyWeightRepository implements BodyWeightRepository {
  readonly items = new Map<string, BodyWeightEntry>();
  private key = (userId: string, date: DateOnly) => `${userId}|${date.value}`;

  async upsert(entry: BodyWeightEntry) {
    this.items.set(this.key(entry.userId, entry.date), entry);
  }
  async list(userId: UserId, range: { from?: DateOnly; to?: DateOnly; limit?: number }) {
    const list = [...this.items.values()]
      .filter((e) => e.userId === userId)
      .filter(
        (e) =>
          (!range.from || e.date.compare(range.from) >= 0) &&
          (!range.to || e.date.compare(range.to) <= 0),
      )
      .sort((a, b) => b.date.compare(a.date));
    return range.limit ? list.slice(0, range.limit) : list;
  }
  async delete(userId: UserId, date: DateOnly) {
    return this.items.delete(this.key(userId, date));
  }
}
