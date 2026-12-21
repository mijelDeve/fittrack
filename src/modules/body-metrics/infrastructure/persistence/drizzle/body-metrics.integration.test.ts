import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { DateOnly } from '@/shared/domain/DateOnly';
import type { UserId } from '@/shared/domain/UserId';
import { closeTestDb, getTestDb, insertTestUser, resetTestDb } from '@/shared/infrastructure/testing/database';
import { BodyWeightEntry } from '../../../domain/BodyWeightEntry';
import { DrizzleBodyWeightRepository } from './DrizzleBodyWeightRepository';

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const ana = uid(1) as UserId;
const luis = uid(2) as UserId;
const entry = (userId: UserId, date: string, weight: number) => BodyWeightEntry.restore({ userId, date: DateOnly.unsafe(date), weight });

describe('DrizzleBodyWeightRepository', () => {
  const repo = new DrizzleBodyWeightRepository(getTestDb());
  beforeEach(async () => {
    await resetTestDb();
    await insertTestUser(ana, 'ana');
    await insertTestUser(luis, 'luis');
  });
  afterAll(closeTestDb);

  it('upsert por (usuario, fecha), rango, límite y aislamiento', async () => {
    await repo.upsert(entry(ana, '2026-12-01', 81.25));
    await repo.upsert(entry(ana, '2026-12-10', 80.5));
    await repo.upsert(entry(ana, '2026-12-10', 80.3));
    await repo.upsert(entry(luis, '2026-12-10', 95));
    const all = await repo.list(ana, {});
    expect(all.map((e) => [e.date.value, e.weight])).toEqual([
      ['2026-12-10', 80.3],
      ['2026-12-01', 81.25],
    ]);
    expect((await repo.list(ana, { from: DateOnly.unsafe('2026-12-05') })).length).toBe(1);
    expect((await repo.list(ana, { limit: 1 }))[0]?.weight).toBe(80.3);
    expect(await repo.delete(luis, DateOnly.unsafe('2026-12-01'))).toBe(false);
    expect(await repo.delete(ana, DateOnly.unsafe('2026-12-01'))).toBe(true);
  });
});
