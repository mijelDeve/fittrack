import { describe, expect, it } from 'vitest';
import type { UserId } from '@/shared/domain/UserId';
import { InMemoryBodyWeightRepository } from '../../infrastructure/persistence/in-memory/InMemoryBodyWeightRepository';
import { DeleteBodyWeight, ListBodyWeight, RecordBodyWeight } from '.';

const ana = 'ana' as UserId;
const luis = 'luis' as UserId;

describe('peso corporal', () => {
  const setup = () => {
    const weights = new InMemoryBodyWeightRepository();
    return {
      record: new RecordBodyWeight({ weights }),
      list: new ListBodyWeight({ weights }),
      remove: new DeleteBodyWeight({ weights }),
    };
  };

  it('registrar el mismo día sobrescribe el valor', async () => {
    const s = setup();
    await s.record.execute(ana, { date: '2026-12-20', weight: 80.4 });
    await s.record.execute(ana, { date: '2026-12-21', weight: 80.1 });
    await s.record.execute(ana, { date: '2026-12-21', weight: 79.9 });
    expect(await s.list.execute(ana)).toEqual([
      { date: '2026-12-21', weight: 79.9 },
      { date: '2026-12-20', weight: 80.4 },
    ]);
    expect(await s.list.execute(luis)).toEqual([]);
  });

  it('valida el rango y la fecha', async () => {
    const s = setup();
    expect((await s.record.execute(ana, { date: '2026-12-21', weight: 0 })).ok).toBe(false);
    expect((await s.record.execute(ana, { date: '2026-12-21', weight: 1000 })).ok).toBe(false);
    expect((await s.record.execute(ana, { date: '2026-13-01', weight: 80 })).ok).toBe(false);
  });

  it('borra solo los registros propios', async () => {
    const s = setup();
    await s.record.execute(ana, { date: '2026-12-21', weight: 80 });
    expect((await s.remove.execute(luis, '2026-12-21')).ok).toBe(false);
    expect((await s.remove.execute(ana, '2026-12-21')).ok).toBe(true);
  });
});
