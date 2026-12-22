'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import {
  MEAL_LABELS,
  MEALS,
  type DayDto,
  type FoodDto,
  type FoodLogEntryDto,
  type MacrosDto,
  type Meal,
} from '@/modules/nutrition';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { TextField } from '@/ui/Field';
import { formatNumber, parseDecimal } from '@/ui/format';
import { CopyIcon, PlusIcon, TrashIcon } from '@/ui/icons';
import { DaySummary } from '@/ui/nutrition/DaySummary';
import { Sheet } from '@/ui/Sheet';
import { useToast } from '@/ui/Toast';
import { copyDayAction, deleteEntryAction, editEntryAction } from '../actions';
import { AddFoodSheet, MacroInputs, MacroPreview, parseMacros } from './AddFoodSheet';

interface NutritionDayProps {
  day: DayDto;
  foods: FoodDto[];
  yesterday: string;
}

const macroLine = (m: MacrosDto) =>
  `P ${formatNumber(m.protein, 0)} · C ${formatNumber(m.carbs, 0)} · G ${formatNumber(m.fat, 0)}`;

export function NutritionDay({ day, foods, yesterday }: NutritionDayProps) {
  const router = useRouter();
  const toast = useToast();
  const [addMeal, setAddMeal] = useState<Meal | null>(null);
  const [lastMeal, setLastMeal] = useState<Meal>('desayuno');
  const [editing, setEditing] = useState<FoodLogEntryDto | null>(null);
  const [copying, startCopy] = useTransition();
  const empty = MEALS.every((m) => day.entries[m].length === 0);

  const copy = (meal?: Meal) =>
    startCopy(async () => {
      const r = await copyDayAction({ from: yesterday, to: day.date, meal });
      if (!r.ok) return void toast.error(r.error);
      toast.success(
        `${r.data.copied} ${r.data.copied === 1 ? 'entrada copiada' : 'entradas copiadas'} del día anterior`,
      );
      router.refresh();
    });

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <DaySummary totals={day.totals} goals={day.goals} />
      </Card>

      {empty ? (
        <Button variant="secondary" onClick={() => copy()} disabled={copying}>
          <CopyIcon className="size-5" /> Copiar todo del día anterior
        </Button>
      ) : null}

      {MEALS.map((meal) => {
        const entries = day.entries[meal];
        const subtotal = day.mealTotals[meal];
        return (
          <section
            key={meal}
            aria-labelledby={`meal-${meal}`}
            className="border-border bg-surface rounded-2xl border"
          >
            <header className="flex items-center justify-between gap-2 px-4 pt-3 pb-2">
              <div>
                <h2 id={`meal-${meal}`} className="text-lg font-semibold">
                  {MEAL_LABELS[meal]}
                </h2>
                <p className="tabular text-muted text-sm">
                  {entries.length > 0
                    ? `${formatNumber(subtotal.kcal, 0)} kcal · ${macroLine(subtotal)}`
                    : 'Sin entradas'}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Copiar ${MEAL_LABELS[meal].toLowerCase()} del día anterior`}
                title="Copiar del día anterior"
                disabled={copying}
                onClick={() => copy(meal)}
              >
                <CopyIcon className="size-5" />
              </Button>
            </header>
            {entries.length > 0 ? (
              <ul className="border-border border-t">
                {entries.map((e) => (
                  <li key={e.id} className="border-border border-b last:border-b-0">
                    <button
                      type="button"
                      onClick={() => setEditing(e)}
                      className="hover:bg-surface-2 press-surface flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate">{e.name}</p>
                        <p className="tabular text-muted text-xs">
                          {e.grams !== null ? `${formatNumber(e.grams)} g · ` : ''}
                          {macroLine(e.macros)}
                        </p>
                      </div>
                      <span className="tabular shrink-0 font-semibold">
                        {formatNumber(e.macros.kcal, 0)} kcal
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="px-2 pb-2">
              <Button
                variant="ghost"
                className="text-accent! w-full"
                aria-label={`Añadir a ${MEAL_LABELS[meal].toLowerCase()}`}
                onClick={() => {
                  setLastMeal(meal);
                  setAddMeal(meal);
                }}
              >
                <PlusIcon className="size-5" /> Añadir
              </Button>
            </div>
          </section>
        );
      })}

      <AddFoodSheet
        open={addMeal !== null}
        meal={addMeal ?? lastMeal}
        date={day.date}
        foods={foods}
        onClose={() => setAddMeal(null)}
        onDone={() => {
          setAddMeal(null);
          router.refresh();
        }}
      />
      <EditEntrySheet
        entry={editing}
        onClose={() => setEditing(null)}
        onDone={() => {
          setEditing(null);
          router.refresh();
        }}
      />
    </div>
  );
}

function EditEntrySheet({
  entry,
  onClose,
  onDone,
}: {
  entry: FoodLogEntryDto | null;
  onClose: () => void;
  onDone: () => void;
}) {
  return (
    <Sheet open={entry !== null} onClose={onClose} title={entry?.name ?? 'Entrada'}>
      {entry ? <EditEntryForm key={entry.id} entry={entry} onDone={onDone} /> : null}
    </Sheet>
  );
}

function EditEntryForm({ entry, onDone }: { entry: FoodLogEntryDto; onDone: () => void }) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const [grams, setGrams] = useState(entry.grams !== null ? String(entry.grams) : '');
  const [macros, setMacros] = useState({
    kcal: String(entry.macros.kcal),
    protein: String(entry.macros.protein),
    carbs: String(entry.macros.carbs),
    fat: String(entry.macros.fat),
  });
  const isQuick = entry.grams === null;
  const g = parseDecimal(grams);
  const validGrams = g !== undefined && Number.isFinite(g) && g > 0;
  const factor = validGrams && entry.grams ? g / entry.grams : 1;
  const preview: MacrosDto = {
    kcal: entry.macros.kcal * factor,
    protein: entry.macros.protein * factor,
    carbs: entry.macros.carbs * factor,
    fat: entry.macros.fat * factor,
  };

  const save = () =>
    start(async () => {
      let input: unknown;
      if (isQuick) {
        const parsed = parseMacros(macros);
        if (!parsed) return void toast.error('Revisa los números');
        input = { macros: parsed };
      } else {
        if (!validGrams) return void toast.error('Escribe una cantidad mayor que 0');
        input = { grams: g };
      }
      const r = await editEntryAction(entry.id, input);
      if (!r.ok) return void toast.error(r.error);
      toast.success('Entrada actualizada');
      onDone();
    });

  const remove = () =>
    start(async () => {
      const r = await deleteEntryAction(entry.id);
      if (!r.ok) return void toast.error(r.error);
      toast.success('Entrada eliminada');
      onDone();
    });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      {isQuick ? (
        <MacroInputs value={macros} onChange={setMacros} />
      ) : (
        <>
          <TextField
            label="Gramos"
            inputMode="decimal"
            autoFocus
            value={grams}
            onChange={(e) => setGrams(e.target.value)}
          />
          <MacroPreview macros={preview} />
        </>
      )}
      <div className="flex gap-2">
        <Button variant="danger" onClick={remove} disabled={pending} className="flex-1">
          <TrashIcon className="size-5" /> Eliminar
        </Button>
        <Button type="submit" disabled={pending} className="flex-1">
          Guardar
        </Button>
      </div>
    </form>
  );
}
