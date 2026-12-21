import { beforeEach, describe, expect, it } from 'vitest';
import type { UserId } from '@/shared/domain/UserId';
import { SequentialIdGenerator } from '@/shared/infrastructure/testing/SequentialIdGenerator';
import {
  InMemoryFoodLogRepository,
  InMemoryFoodRepository,
  InMemoryNutritionGoalsRepository,
} from '../../infrastructure/persistence/in-memory/InMemoryNutritionRepositories';
import {
  CopyDay,
  CreateFood,
  CreateFoodAndLog,
  DeleteEntry,
  DeleteFood,
  EditEntry,
  GetDay,
  GetGoals,
  ListFoods,
  LogFood,
  QuickAddEntry,
  SeedDefaultFoods,
  SetGoals,
  UpdateFood,
} from '.';

const ana = 'ana' as UserId;
const luis = 'luis' as UserId;

function setup() {
  const foods = new InMemoryFoodRepository();
  const log = new InMemoryFoodLogRepository();
  const goals = new InMemoryNutritionGoalsRepository();
  const ids = new SequentialIdGenerator();
  return {
    seed: new SeedDefaultFoods({ foods, ids }),
    list: new ListFoods({ foods, log }),
    create: new CreateFood({ foods, ids }),
    update: new UpdateFood({ foods }),
    remove: new DeleteFood({ foods }),
    logFood: new LogFood({ foods, log, ids }),
    quick: new QuickAddEntry({ log, ids }),
    createAndLog: new CreateFoodAndLog({ foods, log, ids }),
    edit: new EditEntry({ log }),
    deleteEntry: new DeleteEntry({ log }),
    copy: new CopyDay({ log, ids }),
    day: new GetDay({ log, goals }),
    getGoals: new GetGoals({ goals }),
    setGoals: new SetGoals({ goals }),
  };
}

const chicken = {
  name: 'Pollo',
  per100g: { kcal: 165, protein: 31, carbs: 0, fat: 3.6 },
  servingGrams: 150,
};

describe('casos de uso de nutrición', () => {
  let s: ReturnType<typeof setup>;
  beforeEach(() => {
    s = setup();
  });

  it('carga el catálogo inicial', async () => {
    await s.seed.execute(ana);
    expect((await s.list.execute(ana)).length).toBeGreaterThanOrEqual(25);
    expect(await s.list.execute(luis)).toEqual([]);
  });

  it('registra comidas y calcula los totales del día', async () => {
    const food = await s.create.execute(ana, chicken);
    if (!food.ok) throw new Error();
    await s.logFood.execute(ana, {
      date: '2026-12-21',
      meal: 'almuerzo',
      foodId: food.value.id,
      grams: 200,
    });
    await s.quick.execute(ana, {
      date: '2026-12-21',
      meal: 'snack',
      macros: { kcal: 200, protein: 5, carbs: 30, fat: 6 },
    });
    const day = await s.day.execute(ana, '2026-12-21');
    if (!day.ok) throw new Error();
    expect(day.value.totals).toEqual({ kcal: 530, protein: 67, carbs: 30, fat: 13.2 });
    expect(day.value.entries.almuerzo).toHaveLength(1);
    expect(day.value.mealTotals.snack.kcal).toBe(200);
    expect(day.value.goals.kcal).toBe(2200); // objetivos por defecto
  });

  it('editar un alimento no altera el histórico y borrarlo tampoco', async () => {
    const food = await s.create.execute(ana, chicken);
    if (!food.ok) throw new Error();
    await s.logFood.execute(ana, {
      date: '2026-12-21',
      meal: 'cena',
      foodId: food.value.id,
      grams: 100,
    });
    await s.update.execute(ana, food.value.id, {
      ...chicken,
      per100g: { kcal: 300, protein: 20, carbs: 0, fat: 25 },
    });
    let day = await s.day.execute(ana, '2026-12-21');
    expect(day.ok && day.value.totals.kcal).toBe(165);
    await s.remove.execute(ana, food.value.id);
    day = await s.day.execute(ana, '2026-12-21');
    expect(day.ok && day.value.totals.kcal).toBe(165);
  });

  it('ordena los alimentos por uso', async () => {
    const a = await s.create.execute(ana, { ...chicken, name: 'A' });
    const b = await s.create.execute(ana, { ...chicken, name: 'B' });
    if (!a.ok || !b.ok) throw new Error();
    await s.logFood.execute(ana, {
      date: '2026-12-21',
      meal: 'cena',
      foodId: b.value.id,
      grams: 100,
    });
    expect((await s.list.execute(ana)).map((f) => f.name)).toEqual(['B', 'A']);
  });

  it('crea un alimento y lo registra en un paso', async () => {
    const r = await s.createAndLog.execute(ana, {
      food: chicken,
      date: '2026-12-21',
      meal: 'cena',
      grams: 150,
    });
    expect(r.ok && r.value.entry.macros.kcal).toBe(247.5);
    expect((await s.list.execute(ana))[0]?.uses).toBe(1);
  });

  it('edita gramos y elimina entradas, solo del propio usuario', async () => {
    const food = await s.create.execute(ana, chicken);
    if (!food.ok) throw new Error();
    const entry = await s.logFood.execute(ana, {
      date: '2026-12-21',
      meal: 'cena',
      foodId: food.value.id,
      grams: 100,
    });
    if (!entry.ok) throw new Error();
    expect((await s.edit.execute(luis, entry.value.id, { grams: 50 })).ok).toBe(false);
    const edited = await s.edit.execute(ana, entry.value.id, { grams: 50 });
    expect(edited.ok && edited.value.macros.kcal).toBe(82.5);
    expect((await s.deleteEntry.execute(luis, entry.value.id)).ok).toBe(false);
    expect((await s.deleteEntry.execute(ana, entry.value.id)).ok).toBe(true);
    // No se puede registrar un alimento de otro usuario
    expect(
      (
        await s.logFood.execute(luis, {
          date: '2026-12-21',
          meal: 'cena',
          foodId: food.value.id,
          grams: 100,
        })
      ).ok,
    ).toBe(false);
  });

  it('copia el día entero o una comida', async () => {
    await s.quick.execute(ana, {
      date: '2026-12-20',
      meal: 'desayuno',
      macros: { kcal: 400, protein: 20, carbs: 50, fat: 10 },
    });
    await s.quick.execute(ana, {
      date: '2026-12-20',
      meal: 'cena',
      macros: { kcal: 600, protein: 40, carbs: 60, fat: 20 },
    });
    const all = await s.copy.execute(ana, { from: '2026-12-20', to: '2026-12-21' });
    expect(all.ok && all.value.copied).toBe(2);
    const onlyDinner = await s.copy.execute(ana, {
      from: '2026-12-20',
      to: '2026-12-22',
      meal: 'cena',
    });
    expect(onlyDinner.ok && onlyDinner.value.copied).toBe(1);
    const day = await s.day.execute(ana, '2026-12-22');
    expect(day.ok && day.value.totals.kcal).toBe(600);
    expect((await s.copy.execute(ana, { from: '2026-12-19', to: '2026-12-21' })).ok).toBe(false);
    expect((await s.copy.execute(luis, { from: '2026-12-20', to: '2026-12-21' })).ok).toBe(false);
  });

  it('guarda objetivos y unidad', async () => {
    expect(
      (
        await s.setGoals.execute(ana, {
          kcal: 2500,
          protein: 180,
          carbs: 280,
          fat: 80,
          weightUnit: 'lb',
        })
      ).ok,
    ).toBe(true);
    expect(await s.getGoals.execute(ana)).toMatchObject({ kcal: 2500, weightUnit: 'lb' });
    expect((await s.getGoals.execute(luis)).kcal).toBe(2200);
  });
});
