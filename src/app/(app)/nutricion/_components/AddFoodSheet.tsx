'use client';

import { useMemo, useState, useTransition } from 'react';
import {
  macrosForGrams,
  MEAL_LABELS,
  type FoodDto,
  type MacrosDto,
  type Meal,
} from '@/modules/nutrition';
import { Button } from '@/ui/Button';
import { cn } from '@/ui/cn';
import { inputClass, TextField } from '@/ui/Field';
import { formatNumber, parseDecimal } from '@/ui/format';
import { SearchIcon } from '@/ui/icons';
import { MACRO_META } from '@/ui/nutrition/MacroBar';
import { Sheet } from '@/ui/Sheet';
import { useToast } from '@/ui/Toast';
import { createFoodAndLogAction, logFoodAction, quickAddAction } from '../actions';

type Tab = 'buscar' | 'rapida' | 'nuevo';

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'buscar', label: 'Buscar alimento' },
  { id: 'rapida', label: 'Entrada rápida' },
  { id: 'nuevo', label: 'Nuevo alimento' },
];

const normalize = (s: string) =>
  s
    .toLocaleLowerCase('es')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '');

interface AddFoodSheetProps {
  open: boolean;
  meal: Meal;
  date: string;
  foods: FoodDto[];
  onClose: () => void;
  onDone: () => void;
}

export function AddFoodSheet({ open, meal, date, foods, onClose, onDone }: AddFoodSheetProps) {
  const [tab, setTab] = useState<Tab>('buscar');
  return (
    <Sheet open={open} onClose={onClose} title={`Añadir a ${MEAL_LABELS[meal].toLowerCase()}`}>
      <div
        role="tablist"
        aria-label="Forma de añadir"
        className="bg-surface-2 mb-4 grid grid-cols-3 gap-1 rounded-xl p-1"
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={cn(
              'min-h-11 rounded-lg px-1 text-sm leading-tight font-medium',
              tab === t.id ? 'bg-surface text-text shadow-sm' : 'text-muted',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === 'buscar' ? (
          <SearchFood foods={foods} meal={meal} date={date} onDone={onDone} />
        ) : null}
        {tab === 'rapida' ? <QuickEntry meal={meal} date={date} onDone={onDone} /> : null}
        {tab === 'nuevo' ? <NewFood meal={meal} date={date} onDone={onDone} /> : null}
      </div>
    </Sheet>
  );
}

export function MacroPreview({ macros }: { macros: MacrosDto }) {
  return (
    <dl
      className="bg-surface-2 grid grid-cols-4 gap-2 rounded-xl p-3 text-center"
      aria-live="polite"
    >
      <div>
        <dt className="text-muted text-xs">kcal</dt>
        <dd className="tabular text-lg font-bold">{formatNumber(macros.kcal, 0)}</dd>
      </div>
      {(['protein', 'carbs', 'fat'] as const).map((k) => (
        <div key={k}>
          <dt className="text-muted text-xs">
            <span
              aria-hidden
              className="mr-1 inline-block size-2 rounded-full"
              style={{ background: MACRO_META[k].color }}
            />
            <abbr title={MACRO_META[k].label} className="no-underline">
              {MACRO_META[k].abbr}
            </abbr>
          </dt>
          <dd className="tabular text-lg font-bold">{formatNumber(macros[k], 1)} g</dd>
        </div>
      ))}
    </dl>
  );
}

function SearchFood({
  foods,
  meal,
  date,
  onDone,
}: {
  foods: FoodDto[];
  meal: Meal;
  date: string;
  onDone: () => void;
}) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<FoodDto | null>(null);
  const [grams, setGrams] = useState('');
  const [pending, start] = useTransition();
  const toast = useToast();

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    return (q ? foods.filter((f) => normalize(f.name).includes(q)) : foods).slice(0, 60);
  }, [foods, query]);

  if (selected) {
    const g = parseDecimal(grams) ?? selected.servingGrams;
    const valid = Number.isFinite(g) && g > 0;
    const submit = () =>
      start(async () => {
        const r = await logFoodAction({ date, meal, foodId: selected.id, grams: g });
        if (!r.ok) return void toast.error(r.error);
        toast.success(`${selected.name} añadido`);
        onDone();
      });
    return (
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) submit();
        }}
      >
        <div>
          <p className="text-lg font-semibold">{selected.name}</p>
          <p className="text-muted text-sm">
            Por 100 g: {formatNumber(selected.per100g.kcal, 0)} kcal · P{' '}
            {formatNumber(selected.per100g.protein)} · C {formatNumber(selected.per100g.carbs)} · G{' '}
            {formatNumber(selected.per100g.fat)}
          </p>
        </div>
        <TextField
          label="Gramos"
          inputMode="decimal"
          autoFocus
          value={grams}
          placeholder={String(selected.servingGrams)}
          hint={`Ración por defecto: ${formatNumber(selected.servingGrams)} g`}
          error={valid ? undefined : 'Escribe una cantidad mayor que 0'}
          onChange={(e) => setGrams(e.target.value)}
        />
        <MacroPreview
          macros={
            valid ? macrosForGrams(selected.per100g, g) : { kcal: 0, protein: 0, carbs: 0, fat: 0 }
          }
        />
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={() => setSelected(null)}>
            Volver
          </Button>
          <Button type="submit" className="flex-1" disabled={!valid || pending}>
            {pending ? 'Añadiendo…' : 'Añadir'}
          </Button>
        </div>
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <SearchIcon className="text-muted pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar alimento"
          aria-label="Buscar alimento"
          className={cn(inputClass, 'pl-10')}
        />
      </div>
      {filtered.length === 0 ? (
        <p className="text-muted py-4 text-center text-sm">
          Sin resultados. Créalo en «Nuevo alimento».
        </p>
      ) : (
        <ul className="border-border overflow-hidden rounded-2xl border">
          {filtered.map((f) => (
            <li key={f.id} className="border-border border-b last:border-b-0">
              <button
                type="button"
                onClick={() => {
                  setSelected(f);
                  setGrams('');
                }}
                className="hover:bg-surface-2 press-surface flex min-h-12 w-full items-center justify-between gap-3 px-3 py-2 text-left"
              >
                <span>{f.name}</span>
                <span className="tabular text-muted shrink-0 text-xs">
                  {formatNumber(f.per100g.kcal, 0)} kcal/100 g
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export type MacroFields = Record<keyof MacrosDto, string>;
const emptyMacros: MacroFields = { kcal: '', protein: '', carbs: '', fat: '' };

export function parseMacros(fields: MacroFields): MacrosDto | null {
  const values = Object.fromEntries(
    Object.entries(fields).map(([k, v]) => [k, parseDecimal(v) ?? 0]),
  ) as unknown as MacrosDto;
  return Object.values(values).every((n) => Number.isFinite(n) && n >= 0) ? values : null;
}

export function MacroInputs({
  value,
  onChange,
  suffix,
}: {
  value: MacroFields;
  onChange: (v: MacroFields) => void;
  suffix?: string;
}) {
  const field = (key: keyof MacrosDto, label: string) => (
    <TextField
      label={`${label}${suffix ?? ''}`}
      inputMode="decimal"
      value={value[key]}
      placeholder="0"
      onChange={(e) => onChange({ ...value, [key]: e.target.value })}
    />
  );
  return (
    <div className="grid grid-cols-2 gap-3">
      {field('kcal', 'Calorías (kcal)')}
      {field('protein', 'Proteína (g)')}
      {field('carbs', 'Carbohidratos (g)')}
      {field('fat', 'Grasa (g)')}
    </div>
  );
}

function QuickEntry({ meal, date, onDone }: { meal: Meal; date: string; onDone: () => void }) {
  const [name, setName] = useState('');
  const [macros, setMacros] = useState<MacroFields>(emptyMacros);
  const [pending, start] = useTransition();
  const toast = useToast();
  const submit = () => {
    const parsed = parseMacros(macros);
    if (!parsed) return toast.error('Revisa los números');
    start(async () => {
      const r = await quickAddAction({ date, meal, name: name.trim() || null, macros: parsed });
      if (!r.ok) return void toast.error(r.error);
      toast.success('Entrada añadida');
      onDone();
    });
  };
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <TextField
        label="Descripción (opcional)"
        value={name}
        maxLength={80}
        placeholder="Ej. Menú del día"
        onChange={(e) => setName(e.target.value)}
      />
      <MacroInputs value={macros} onChange={setMacros} />
      <Button type="submit" disabled={pending} className="mt-1">
        {pending ? 'Añadiendo…' : 'Añadir entrada'}
      </Button>
    </form>
  );
}

function NewFood({ meal, date, onDone }: { meal: Meal; date: string; onDone: () => void }) {
  const [name, setName] = useState('');
  const [serving, setServing] = useState('100');
  const [grams, setGrams] = useState('');
  const [macros, setMacros] = useState<MacroFields>(emptyMacros);
  const [pending, start] = useTransition();
  const toast = useToast();
  const servingG = parseDecimal(serving);
  const g = parseDecimal(grams) ?? servingG;
  const per100 = parseMacros(macros);

  const submit = () => {
    if (!name.trim()) return toast.error('Escribe un nombre');
    if (!per100 || !servingG || !g || servingG <= 0 || g <= 0)
      return toast.error('Revisa los números');
    start(async () => {
      const r = await createFoodAndLogAction({
        date,
        meal,
        grams: g,
        food: { name, per100g: per100, servingGrams: servingG },
      });
      if (!r.ok) return void toast.error(r.error);
      toast.success(`${r.data.name} creado y añadido`);
      onDone();
    });
  };

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <TextField
        label="Nombre"
        value={name}
        maxLength={80}
        required
        onChange={(e) => setName(e.target.value)}
      />
      <p className="text-muted text-sm font-medium">Valores por 100 g</p>
      <MacroInputs value={macros} onChange={setMacros} />
      <div className="grid grid-cols-2 gap-3">
        <TextField
          label="Ración (g)"
          inputMode="decimal"
          value={serving}
          onChange={(e) => setServing(e.target.value)}
        />
        <TextField
          label="Cantidad a registrar (g)"
          inputMode="decimal"
          value={grams}
          placeholder={serving}
          onChange={(e) => setGrams(e.target.value)}
        />
      </div>
      {per100 && g && g > 0 ? <MacroPreview macros={macrosForGrams(per100, g)} /> : null}
      <Button type="submit" disabled={pending} className="mt-1">
        {pending ? 'Guardando…' : 'Crear y añadir'}
      </Button>
    </form>
  );
}
