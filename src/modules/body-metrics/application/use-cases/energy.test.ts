import { describe, expect, it } from 'vitest';
import { DateOnly } from '@/shared/domain/DateOnly';
import type { UserId } from '@/shared/domain/UserId';
import { FixedClock } from '@/shared/infrastructure/testing/FixedClock';
import { ageOn, EnergyProfile } from '../../domain/EnergyProfile';
import { InMemoryBodyWeightRepository } from '../../infrastructure/persistence/in-memory/InMemoryBodyWeightRepository';
import { InMemoryEnergyProfileRepository } from '../../infrastructure/persistence/in-memory/InMemoryEnergyProfileRepository';
import { estimateEnergy } from '../calculations';
import type { EnergyProfileDto } from '../dto';
import { GetEnergyOverview, RecordBodyWeight, SaveEnergyProfile } from '.';

const ana = 'ana' as UserId;
const d = (s: string) => DateOnly.unsafe(s);
const today = '2026-12-23';

const hombre: EnergyProfileDto = {
  sex: 'male',
  birthDate: '1996-06-15', // 30 años
  heightCm: 178,
  activityLevel: 'moderate',
  goal: 'lose_moderate',
};

describe('perfil energético', () => {
  it('calcula la edad con años cumplidos', () => {
    expect(ageOn(d('1996-12-23'), d(today))).toBe(30);
    expect(ageOn(d('1996-12-24'), d(today))).toBe(29);
    expect(ageOn(d('2000-02-29'), d('2026-02-28'))).toBe(25);
    expect(ageOn(d('2000-02-29'), d('2026-03-01'))).toBe(26);
  });

  it('estima TMB (Mifflin-St Jeor), gasto total con rango y meta', () => {
    // TMB = 10·80 + 6,25·178 − 5·30 + 5 = 1767,5 → GET = ×1,55 = 2739,6
    expect(estimateEnergy({ profile: hombre, weight: 80, weightUnit: 'kg', today })).toEqual({
      age: 30,
      bmr: 1770,
      tdee: 2750,
      tdeeRange: { min: 2600, max: 2900 },
      adjustment: { min: -400, max: -300 },
      target: { min: 2350, max: 2450 },
    });
  });

  it('usa la fórmula femenina y los demás objetivos', () => {
    const mujer: EnergyProfileDto = {
      sex: 'female',
      birthDate: '2001-01-01', // 25 años
      heightCm: 165,
      activityLevel: 'sedentary',
      goal: 'maintain',
    };
    // TMB = 600 + 1031,25 − 125 − 161 = 1345,25 → GET = ×1,2 = 1614,3
    const e = estimateEnergy({ profile: mujer, weight: 60, weightUnit: 'kg', today });
    expect(e).toMatchObject({ bmr: 1345, tdee: 1600, target: { min: 1600, max: 1600 } });
    const gain = estimateEnergy({
      profile: { ...mujer, goal: 'gain' },
      weight: 60,
      weightUnit: 'kg',
      today,
    });
    expect(gain?.target).toEqual({ min: 1800, max: 1900 });
  });

  it('convierte libras a kilos', () => {
    const kg = estimateEnergy({ profile: hombre, weight: 80, weightUnit: 'kg', today });
    const lb = estimateEnergy({ profile: hombre, weight: 176.37, weightUnit: 'lb', today });
    expect(lb).toEqual(kg);
  });

  it('rechaza datos fuera de rango', () => {
    const create = (patch: Partial<EnergyProfileDto>) =>
      EnergyProfile.create(
        { ...hombre, ...patch, userId: ana, birthDate: d(patch.birthDate ?? hombre.birthDate) },
        d(today),
      );
    expect(create({ heightCm: 90 })).toMatchObject({ ok: false, error: { field: 'heightCm' } });
    expect(create({ birthDate: '2015-01-01' })).toMatchObject({
      ok: false,
      error: { field: 'birthDate' },
    });
    expect(create({ goal: 'otro' as never })).toMatchObject({ ok: false });
    expect(estimateEnergy({ profile: hombre, weight: 0, weightUnit: 'kg', today })).toBeNull();
  });

  it('el resumen usa el último peso hasta hoy y sin perfil no estima', async () => {
    const profiles = new InMemoryEnergyProfileRepository();
    const weights = new InMemoryBodyWeightRepository();
    const clock = new FixedClock(new Date('2026-12-23T15:00:00Z'), today);
    const save = new SaveEnergyProfile({ profiles, clock });
    const overview = new GetEnergyOverview({ profiles, weights, clock });
    const record = new RecordBodyWeight({ weights });

    await record.execute(ana, { date: '2026-12-20', weight: 81 });
    await record.execute(ana, { date: '2026-12-22', weight: 80 });
    await record.execute(ana, { date: '2026-12-30', weight: 70 }); // futuro: se ignora
    expect(await overview.execute(ana, { weightUnit: 'kg' })).toMatchObject({
      profile: null,
      latestWeight: { date: '2026-12-22', weight: 80 },
      estimate: null,
    });

    expect(await save.execute(ana, hombre)).toMatchObject({ ok: true, value: hombre });
    const r = await overview.execute(ana, { weightUnit: 'kg' });
    expect(r.profile).toEqual(hombre);
    expect(r.estimate).toMatchObject({ bmr: 1770, tdee: 2750 });
    expect((await save.execute(ana, { ...hombre, birthDate: '1996-02-30' })).ok).toBe(false);
  });
});
