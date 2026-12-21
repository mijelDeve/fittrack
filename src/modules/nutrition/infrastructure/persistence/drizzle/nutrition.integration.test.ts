import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { DateOnly } from '@/shared/domain/DateOnly';
import type { UserId } from '@/shared/domain/UserId';
import { closeTestDb, getTestDb, insertTestUser, resetTestDb } from '@/shared/infrastructure/testing/database';
import { Food } from '../../../domain/Food';
import { FoodLogEntry } from '../../../domain/FoodLogEntry';
import { NutritionGoals } from '../../../domain/NutritionGoals';
import { DrizzleFoodLogRepository } from './DrizzleFoodLogRepository';
import { DrizzleFoodRepository } from './DrizzleFoodRepository';
import { DrizzleNutritionGoalsRepository } from './DrizzleNutritionGoalsRepository';

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const ana = uid(1) as UserId;
const luis = uid(2) as UserId;
const date = DateOnly.unsafe('2026-12-21');

describe('Drizzle nutrition repositories', () => {
  const foods = new DrizzleFoodRepository(getTestDb());
  const log = new DrizzleFoodLogRepository(getTestDb());
  const goals = new DrizzleNutritionGoalsRepository(getTestDb());
  const food = Food.restore({ id: uid(10), userId: ana, name: 'Avena', servingGrams: 40, per100g: { kcal: 389, protein: 16.9, carbs: 66.3, fat: 6.9 } });

  beforeEach(async () => {
    await resetTestDb();
    await insertTestUser(ana, 'ana');
    await insertTestUser(luis, 'luis');
    await foods.save(food);
  });
  afterAll(closeTestDb);

  it('alimentos: guarda decimales exactos y aísla por usuario', async () => {
    expect((await foods.findById(ana, food.id))?.per100g.toJSON()).toEqual(food.per100g.toJSON());
    expect(await foods.findById(luis, food.id)).toBeNull();
    expect(await foods.list(luis)).toEqual([]);
    expect(await foods.delete(luis, food.id)).toBe(false);
  });

  it('diario: instantánea, edición, uso y borrado del alimento', async () => {
    const entry = FoodLogEntry.fromFood({ id: uid(20), date, meal: 'desayuno', food, grams: 60 });
    if (!entry.ok) throw new Error();
    await log.save(entry.value);
    entry.value.changeGrams(80);
    await log.save(entry.value);
    const [loaded] = await log.listByDate(ana, date);
    expect(loaded?.grams).toBe(80);
    expect(loaded?.macros.toJSON()).toEqual(entry.value.macros.toJSON());
    expect((await log.foodUsage(ana)).get(food.id)).toBe(1);
    expect(await log.listByDate(luis, date)).toEqual([]);
    expect(await log.findById(luis, uid(20))).toBeNull();

    await foods.delete(ana, food.id);
    const [kept] = await log.listByDate(ana, date);
    expect(kept?.foodId).toBeNull();
    expect(kept?.macros.kcal).toBe(entry.value.macros.kcal);
    expect(await log.delete(ana, uid(20))).toBe(true);
  });

  it('objetivos: upsert por usuario', async () => {
    expect(await goals.get(ana)).toBeNull();
    await goals.save(ana, NutritionGoals.restore({ kcal: 2000, protein: 150, carbs: 200, fat: 60, weightUnit: 'kg' }));
    await goals.save(ana, NutritionGoals.restore({ kcal: 2100, protein: 160, carbs: 200, fat: 60, weightUnit: 'lb' }));
    expect((await goals.get(ana))?.props).toEqual({ kcal: 2100, protein: 160, carbs: 200, fat: 60, weightUnit: 'lb' });
    expect(await goals.get(luis)).toBeNull();
  });
});
