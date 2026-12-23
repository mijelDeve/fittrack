'use client';

import { useState, useTransition } from 'react';
import {
  estimateEnergy,
  type ActivityLevel,
  type EnergyGoal,
  type EnergyOverviewDto,
  type Range,
  type Sex,
} from '@/modules/body-metrics';
import type { GoalsDto } from '@/modules/nutrition';
import { Button } from '@/ui/Button';
import { SelectField, TextField } from '@/ui/Field';
import { formatNumber, formatShortDate, parseDecimal } from '@/ui/format';
import { useToast } from '@/ui/Toast';
import { saveEnergyProfileAction, saveGoalsAction } from '../actions';

const ACTIVITY_LABELS: Record<ActivityLevel, string> = {
  sedentary: 'Sedentario (poco o nada de ejercicio)',
  light: 'Ligero (1-3 días por semana)',
  moderate: 'Moderado (3-5 días por semana)',
  active: 'Alto (6-7 días por semana)',
  very_active: 'Muy alto (trabajo físico o 2 sesiones al día)',
};

const GOAL_LABELS: Record<EnergyGoal, string> = {
  maintain: 'Mantener el peso',
  lose_mild: 'Bajar grasa: déficit ligero',
  lose_moderate: 'Bajar grasa: déficit moderado',
  lose_fast: 'Bajar grasa: déficit alto',
  gain: 'Ganar músculo: superávit ligero',
};

/** Fila del ajuste y de la meta en la tabla, según el objetivo. */
const GOAL_ROWS: Record<EnergyGoal, { adjustment: string | null; target: string }> = {
  maintain: { adjustment: null, target: 'Meta para mantener el peso' },
  lose_mild: { adjustment: 'Déficit ligero', target: 'Meta para bajar grasa' },
  lose_moderate: { adjustment: 'Déficit moderado', target: 'Meta para bajar grasa' },
  lose_fast: { adjustment: 'Déficit alto', target: 'Meta para bajar grasa' },
  gain: { adjustment: 'Superávit ligero', target: 'Meta para ganar músculo' },
};

const kcal = (n: number) => formatNumber(n, 0);
const range = ({ min, max }: Range) => (min === max ? kcal(min) : `${kcal(min)}-${kcal(max)}`);
const absRange = ({ min, max }: Range) =>
  range({
    min: Math.min(Math.abs(min), Math.abs(max)),
    max: Math.max(Math.abs(min), Math.abs(max)),
  });

export function EnergyCard({ overview, goals }: { overview: EnergyOverviewDto; goals: GoalsDto }) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const p = overview.profile;
  const [sex, setSex] = useState<Sex | ''>(p?.sex ?? '');
  const [birthDate, setBirthDate] = useState(p?.birthDate ?? '');
  const [height, setHeight] = useState(p ? String(p.heightCm) : '');
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(p?.activityLevel ?? 'moderate');
  const [goal, setGoal] = useState<EnergyGoal>(p?.goal ?? 'lose_moderate');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const heightCm = parseDecimal(height);
  const weight = overview.latestWeight;
  const unit = goals.weightUnit;
  const estimate =
    sex && heightCm !== undefined && weight
      ? estimateEnergy({
          profile: { sex, birthDate, heightCm, activityLevel, goal },
          weight: weight.weight,
          weightUnit: unit,
          today: overview.today,
        })
      : null;
  const suggested = estimate ? Math.round((estimate.target.min + estimate.target.max) / 2) : null;

  /** Guarda el perfil y, si se pide, usa la meta como objetivo diario de calorías. */
  const save = (applyTarget: boolean) =>
    start(async () => {
      if (!sex) return setErrors({ sex: 'Elige el sexo' });
      if (!birthDate) return setErrors({ birthDate: 'Escribe tu fecha de nacimiento' });
      if (heightCm === undefined || !Number.isFinite(heightCm))
        return setErrors({ heightCm: 'Escribe tu altura en cm' });
      const r = await saveEnergyProfileAction({ sex, birthDate, heightCm, activityLevel, goal });
      if (!r.ok) {
        setErrors({ ...r.fieldErrors, ...(r.field ? { [r.field]: r.error } : {}) });
        return void toast.error(r.error);
      }
      setErrors({});
      if (applyTarget && suggested !== null) {
        const g = await saveGoalsAction({ ...goals, kcal: suggested });
        if (!g.ok) return void toast.error(g.error);
        return void toast.success(`Objetivo de calorías: ${kcal(suggested)} kcal`);
      }
      toast.success('Datos guardados');
    });

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        save(false);
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <SelectField
          label="Sexo"
          value={sex}
          error={errors.sex}
          onChange={(e) => setSex(e.target.value as Sex)}
        >
          <option value="" disabled>
            Elige…
          </option>
          <option value="male">Hombre</option>
          <option value="female">Mujer</option>
        </SelectField>
        <TextField
          label="Altura (cm)"
          inputMode="decimal"
          value={height}
          error={errors.heightCm}
          placeholder="175"
          onChange={(e) => setHeight(e.target.value)}
        />
      </div>
      <TextField
        label="Fecha de nacimiento"
        type="date"
        value={birthDate}
        max={overview.today}
        error={errors.birthDate}
        onChange={(e) => setBirthDate(e.target.value)}
      />
      <SelectField
        label="Actividad física"
        value={activityLevel}
        error={errors.activityLevel}
        onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
      >
        {Object.entries(ACTIVITY_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </SelectField>
      <SelectField
        label="Objetivo"
        value={goal}
        error={errors.goal}
        onChange={(e) => setGoal(e.target.value as EnergyGoal)}
      >
        {Object.entries(GOAL_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </SelectField>

      {!weight ? (
        <p className="bg-surface-2 text-muted rounded-xl p-3 text-sm">
          Registra tu peso en Inicio para calcular tu gasto calórico.
        </p>
      ) : estimate ? (
        <EnergyTable estimate={estimate} goal={goal} />
      ) : (
        <p className="bg-surface-2 text-muted rounded-xl p-3 text-sm">
          Completa tus datos para ver la estimación.
        </p>
      )}
      {weight && estimate ? (
        <p className="text-muted text-sm">
          Con tu peso de {formatNumber(weight.weight)} {unit} del {formatShortDate(weight.date)} y{' '}
          {estimate.age} años. Es una estimación: ajústala si en 2-3 semanas tu peso no cambia como
          esperas.
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? 'Guardando…' : 'Guardar datos'}
        </Button>
        {suggested !== null && suggested !== goals.kcal ? (
          <Button onClick={() => save(true)} disabled={pending}>
            Usar {kcal(suggested)} kcal como objetivo
          </Button>
        ) : null}
      </div>
    </form>
  );
}

function EnergyTable({
  estimate,
  goal,
}: {
  estimate: NonNullable<ReturnType<typeof estimateEnergy>>;
  goal: EnergyGoal;
}) {
  const rows = GOAL_ROWS[goal];
  return (
    <table className="tabular w-full text-sm" aria-live="polite">
      <thead>
        <tr className="text-muted text-left text-xs">
          <th scope="col" className="pb-1 font-medium">
            <span className="sr-only">Concepto</span>
          </th>
          <th scope="col" className="pb-1 text-right font-medium">
            kcal/día
          </th>
        </tr>
      </thead>
      <tbody className="divide-border divide-y">
        <tr>
          <th scope="row" className="py-2 text-left font-normal">
            Metabolismo basal (TMB)
          </th>
          <td className="py-2 text-right">~{kcal(estimate.bmr)}</td>
        </tr>
        <tr>
          <th scope="row" className="py-2 text-left font-normal">
            Gasto total (GET)
          </th>
          <td className="py-2 text-right">
            ~{kcal(estimate.tdee)}
            <span className="text-muted block text-xs">rango: {range(estimate.tdeeRange)}</span>
          </td>
        </tr>
        {rows.adjustment ? (
          <tr>
            <th scope="row" className="py-2 text-left font-normal">
              {rows.adjustment}
            </th>
            <td className="py-2 text-right">{absRange(estimate.adjustment)}</td>
          </tr>
        ) : null}
        <tr>
          <th scope="row" className="py-2 text-left font-semibold">
            {rows.target}
          </th>
          <td className="py-2 text-right font-semibold">{range(estimate.target)}</td>
        </tr>
      </tbody>
    </table>
  );
}
