'use client';

import { useMemo, useState, useTransition } from 'react';
import type { FoodDto } from '@/modules/nutrition';
import { Button } from '@/ui/Button';
import { ConfirmSheet } from '@/ui/ConfirmSheet';
import { TextField } from '@/ui/Field';
import { formatNumber, parseDecimal } from '@/ui/format';
import { Sheet } from '@/ui/Sheet';
import { useToast } from '@/ui/Toast';
import {
  MacroBasisToggle,
  MacroInputs,
  parseMacros,
  Per100gHint,
  toPer100g,
  type MacroBasis,
  type MacroFields,
} from '../../nutricion/_components/AddFoodSheet';
import { deleteFoodAction, saveFoodAction } from '../actions';
import { ManagedList } from './ManagedList';

type Editing = { food: FoodDto | null } | null;

export function FoodManager({ foods }: { foods: FoodDto[] }) {
  const [editing, setEditing] = useState<Editing>(null);
  const sorted = useMemo(
    () => [...foods].sort((a, b) => a.name.localeCompare(b.name, 'es')),
    [foods],
  );
  return (
    <>
      <ManagedList
        items={sorted}
        searchLabel="Buscar alimento"
        empty="Aún no tienes alimentos."
        render={(f) => ({
          title: f.name,
          detail: `${formatNumber(f.per100g.kcal, 0)} kcal / 100 g · ración ${formatNumber(f.servingGrams, 0)} g`,
        })}
        onSelect={(food) => setEditing({ food })}
      />
      <Button
        variant="secondary"
        className="mt-3 self-start"
        onClick={() => setEditing({ food: null })}
      >
        Nuevo alimento
      </Button>
      {editing ? (
        <FoodSheet
          key={editing.food?.id ?? 'nuevo'}
          food={editing.food}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </>
  );
}

const toField = (n: number | undefined) => (n === undefined ? '' : String(n));

function FoodSheet({ food, onClose }: { food: FoodDto | null; onClose: () => void }) {
  const toast = useToast();
  const [name, setName] = useState(food?.name ?? '');
  const [serving, setServing] = useState(toField(food?.servingGrams ?? 100));
  const [macros, setMacros] = useState<MacroFields>({
    kcal: toField(food?.per100g.kcal),
    protein: toField(food?.per100g.protein),
    carbs: toField(food?.per100g.carbs),
    fat: toField(food?.per100g.fat),
  });
  const [basis, setBasis] = useState<MacroBasis>('per100g');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();
  const servingGrams = parseDecimal(serving);
  const typed = parseMacros(macros);
  const per100g = typed && toPer100g(typed, basis, servingGrams);

  const save = () =>
    start(async () => {
      if (!typed) return setErrors({ per100g: 'Revisa los valores nutricionales' });
      if (servingGrams === undefined)
        return setErrors({ servingGrams: 'Escribe la ración habitual en gramos' });
      if (!Number.isFinite(servingGrams) || servingGrams <= 0)
        return setErrors({ servingGrams: 'Escribe una cantidad mayor que 0' });
      if (!per100g) return setErrors({ per100g: 'Revisa los valores nutricionales' });
      const r = await saveFoodAction(food?.id ?? null, { name, per100g, servingGrams });
      if (!r.ok) {
        // Nombre y ración se muestran bajo su campo. El resto (p. ej. los macros) va al aviso general
        const all = { ...r.fieldErrors, ...(r.field ? { [r.field]: r.error } : {}) };
        const next: Record<string, string> = {};
        for (const key of ['name', 'servingGrams'] as const) if (all[key]) next[key] = all[key];
        setErrors(Object.keys(next).length > 0 ? next : { form: r.error });
        return;
      }
      toast.success(food ? 'Alimento actualizado' : 'Alimento creado');
      onClose();
    });
  const remove = () =>
    start(async () => {
      if (!food) return;
      const r = await deleteFoodAction(food.id);
      if (!r.ok) return void toast.error(r.error);
      toast.success('Alimento eliminado');
      onClose();
    });

  return (
    <>
      <Sheet
        // Sigue abierto debajo de la confirmación (los diálogos modales se apilan)
        open
        onClose={onClose}
        title={food ? 'Editar alimento' : 'Nuevo alimento'}
        footer={
          <div className="flex gap-2">
            {food ? (
              <Button variant="danger" onClick={() => setConfirming(true)} disabled={pending}>
                Eliminar
              </Button>
            ) : null}
            <Button className="flex-1" onClick={save} disabled={pending}>
              {pending ? 'Guardando…' : 'Guardar'}
            </Button>
          </div>
        }
      >
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <TextField
            label="Nombre"
            value={name}
            error={errors.name}
            onChange={(e) => setName(e.target.value)}
            maxLength={120}
          />
          <MacroBasisToggle value={basis} onChange={setBasis} />
          <MacroInputs value={macros} onChange={setMacros} />
          {basis === 'serving' ? (
            <Per100gHint per100g={per100g} servingGrams={servingGrams} />
          ) : null}
          <TextField
            label="Ración habitual (g)"
            inputMode="decimal"
            value={serving}
            error={errors.servingGrams}
            onChange={(e) => setServing(e.target.value)}
          />
          {errors.form || errors.per100g ? (
            <p role="alert" className="text-danger text-sm">
              {errors.form ?? errors.per100g}
            </p>
          ) : null}
        </form>
      </Sheet>
      {food ? (
        <ConfirmSheet
          open={confirming}
          title={`¿Eliminar «${food.name}»?`}
          message="Las comidas ya registradas con este alimento se conservan con sus valores."
          confirmLabel="Eliminar"
          danger
          pending={pending}
          onConfirm={remove}
          onClose={() => setConfirming(false)}
        />
      ) : null}
    </>
  );
}
