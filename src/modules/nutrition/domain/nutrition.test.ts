import { describe, expect, it } from 'vitest';
import { DateOnly } from '@/shared/domain/DateOnly';
import type { UserId } from '@/shared/domain/UserId';
import { summarizeDay } from './DailyIntake';
import { Food } from './Food';
import { FoodLogEntry } from './FoodLogEntry';
import { Macros } from './Macros';
import { NutritionGoals } from './NutritionGoals';

const userId = 'u' as UserId;
const date = DateOnly.unsafe('2026-12-21');
const rice = () => {
  const r = Food.create({
    id: 'rice',
    userId,
    name: 'Arroz',
    per100g: { kcal: 130, protein: 2.7, carbs: 28.2, fat: 0.3 },
    servingGrams: 150,
  });
  if (!r.ok) throw new Error(r.error.message);
  return r.value;
};

describe('macros', () => {
  it('calcula macros por gramos', () => {
    expect(rice().macrosFor(150).toJSON()).toEqual({
      kcal: 195,
      protein: 4.05,
      carbs: 42.3,
      fat: 0.45,
    });
    expect(rice().macrosFor(0).toJSON()).toEqual({ kcal: 0, protein: 0, carbs: 0, fat: 0 });
  });

  it('suma sin errores de coma flotante', () => {
    expect(
      Macros.sum([
        { kcal: 0.1, protein: 0.1, carbs: 0.2, fat: 0 },
        { kcal: 0.2, protein: 0.2, carbs: 0.1, fat: 0 },
      ]).toJSON(),
    ).toEqual({
      kcal: 0.3,
      protein: 0.3,
      carbs: 0.3,
      fat: 0,
    });
  });

  it('rechaza valores negativos o imposibles por 100 g', () => {
    expect(Macros.create({ kcal: -1, protein: 0, carbs: 0, fat: 0 }).ok).toBe(false);
    const base = { id: 'x', userId, name: 'X', servingGrams: 100 };
    expect(
      Food.create({ ...base, per100g: { kcal: 950, protein: 0, carbs: 0, fat: 100 } }).ok,
    ).toBe(false);
    expect(
      Food.create({ ...base, per100g: { kcal: 400, protein: 60, carbs: 60, fat: 0 } }).ok,
    ).toBe(false);
    expect(
      Food.create({
        ...base,
        servingGrams: 0,
        per100g: { kcal: 100, protein: 1, carbs: 1, fat: 1 },
      }).ok,
    ).toBe(false);
  });
});

describe('entradas del diario', () => {
  it('guarda una instantánea y escala al cambiar los gramos', () => {
    const e = FoodLogEntry.fromFood({ id: 'e', date, meal: 'almuerzo', food: rice(), grams: 200 });
    if (!e.ok) throw new Error();
    expect(e.value.macros.kcal).toBe(260);
    expect(e.value.changeGrams(100).ok).toBe(true);
    expect(e.value.macros.toJSON()).toEqual({ kcal: 130, protein: 2.7, carbs: 28.2, fat: 0.3 });
    expect(e.value.changeGrams(-5).ok).toBe(false);
  });

  it('entrada rápida: necesita calorías y no admite gramos', () => {
    expect(
      FoodLogEntry.quick({
        id: 'q',
        userId,
        date,
        meal: 'snack',
        macros: { kcal: 0, protein: 0, carbs: 0, fat: 0 },
      }).ok,
    ).toBe(false);
    const q = FoodLogEntry.quick({
      id: 'q',
      userId,
      date,
      meal: 'snack',
      macros: { kcal: 250, protein: 10, carbs: 30, fat: 8 },
    });
    if (!q.ok) throw new Error();
    expect(q.value.name).toBe('Entrada rápida');
    expect(q.value.changeGrams(100).ok).toBe(false);
    expect(q.value.changeMacros({ kcal: 300, protein: 10, carbs: 30, fat: 8 }).ok).toBe(true);
  });

  it('resume el día por comida', () => {
    const a = FoodLogEntry.fromFood({ id: 'a', date, meal: 'almuerzo', food: rice(), grams: 100 });
    const b = FoodLogEntry.quick({
      id: 'b',
      userId,
      date,
      meal: 'cena',
      macros: { kcal: 500, protein: 30, carbs: 50, fat: 20 },
    });
    if (!a.ok || !b.ok) throw new Error();
    const day = summarizeDay([a.value, b.value]);
    expect(day.totals.kcal).toBe(630);
    expect(day.byMeal.almuerzo.kcal).toBe(130);
    expect(day.byMeal.desayuno.kcal).toBe(0);
  });
});

describe('objetivos', () => {
  it('valida rangos', () => {
    expect(
      NutritionGoals.create({ kcal: 2000, protein: 150, carbs: 200, fat: 60, weightUnit: 'kg' }).ok,
    ).toBe(true);
    expect(
      NutritionGoals.create({ kcal: 100, protein: 150, carbs: 200, fat: 60, weightUnit: 'kg' }).ok,
    ).toBe(false);
    expect(
      NutritionGoals.create({ kcal: 2000, protein: -1, carbs: 200, fat: 60, weightUnit: 'kg' }).ok,
    ).toBe(false);
  });
});
