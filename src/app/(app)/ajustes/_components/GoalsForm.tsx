'use client';

import { useState, useTransition } from 'react';
import type { GoalsDto, WeightUnit } from '@/modules/nutrition';
import { Button } from '@/ui/Button';
import { SelectField, TextField } from '@/ui/Field';
import { formatNumber } from '@/ui/format';
import { useToast } from '@/ui/Toast';
import { saveGoalsAction } from '../actions';

export function GoalsForm({ goals }: { goals: GoalsDto }) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const [values, setValues] = useState({
    kcal: String(goals.kcal),
    protein: String(goals.protein),
    carbs: String(goals.carbs),
    fat: String(goals.fat),
  });
  const [unit, setUnit] = useState<WeightUnit>(goals.weightUnit);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const num = (s: string) => Number(s.replace(',', '.'));
  const macroKcal = num(values.protein) * 4 + num(values.carbs) * 4 + num(values.fat) * 9;

  const submit = () =>
    start(async () => {
      const r = await saveGoalsAction({
        kcal: num(values.kcal),
        protein: num(values.protein),
        carbs: num(values.carbs),
        fat: num(values.fat),
        weightUnit: unit,
      });
      if (!r.ok) {
        setErrors({
          ...(r.field ? { [r.field]: r.error } : {}),
          ...('fieldErrors' in r ? r.fieldErrors : {}),
        });
        return void toast.error(r.error);
      }
      setErrors({});
      toast.success('Objetivos guardados');
    });

  const field = (key: keyof typeof values, label: string) => (
    <TextField
      label={label}
      inputMode="numeric"
      value={values[key]}
      error={errors[key]}
      onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
    />
  );

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        {field('kcal', 'Calorías (kcal)')}
        {field('protein', 'Proteína (g)')}
        {field('carbs', 'Carbohidratos (g)')}
        {field('fat', 'Grasa (g)')}
      </div>
      {Number.isFinite(macroKcal) ? (
        <p className="tabular text-muted text-sm">
          Los macros suman {formatNumber(macroKcal, 0)} kcal.
        </p>
      ) : null}
      <SelectField
        label="Unidad de peso"
        value={unit}
        onChange={(e) => setUnit(e.target.value as WeightUnit)}
        hint="Cambiar la unidad no convierte los valores ya registrados."
      >
        <option value="kg">Kilogramos (kg)</option>
        <option value="lb">Libras (lb)</option>
      </SelectField>
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? 'Guardando…' : 'Guardar objetivos'}
      </Button>
    </form>
  );
}
