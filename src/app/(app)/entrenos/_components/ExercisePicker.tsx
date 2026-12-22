'use client';

import { useMemo, useState, useTransition } from 'react';
import {
  MUSCLE_GROUP_LABELS,
  MUSCLE_GROUPS,
  type ExerciseDto,
  type MuscleGroup,
} from '@/modules/training';
import { Button } from '@/ui/Button';
import { inputClass, SelectField } from '@/ui/Field';
import { formatShortDate } from '@/ui/format';
import { PlusIcon, SearchIcon } from '@/ui/icons';
import { Sheet } from '@/ui/Sheet';
import { useToast } from '@/ui/Toast';
import { createExerciseAction } from '../actions';

const normalize = (s: string) =>
  s
    .toLocaleLowerCase('es')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim();

interface ExercisePickerProps {
  open: boolean;
  onClose: () => void;
  exercises: ExerciseDto[];
  onPick: (exercise: ExerciseDto) => void;
  onCreated: (exercise: ExerciseDto) => void;
  currentYear: number;
}

export function ExercisePicker({
  open,
  onClose,
  exercises,
  onPick,
  onCreated,
  currentYear,
}: ExercisePickerProps) {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<MuscleGroup>('other');
  const [pending, startTransition] = useTransition();
  const toast = useToast();

  const q = normalize(query);
  const groups = useMemo(() => {
    const filtered = exercises.filter((e) => !q || normalize(e.name).includes(q));
    const byGroup = new Map<MuscleGroup, ExerciseDto[]>();
    for (const e of filtered)
      byGroup.set(e.muscleGroup, [...(byGroup.get(e.muscleGroup) ?? []), e]);
    // Dentro de cada grupo: uso reciente primero (la lista ya viene ordenada así).
    // Los grupos se ordenan por su ejercicio usado más recientemente.
    return [...byGroup.entries()].sort(([ga, a], [gb, b]) => {
      const la = a[0]?.lastUsed ?? '';
      const lb = b[0]?.lastUsed ?? '';
      if (la !== lb) return lb.localeCompare(la);
      return MUSCLE_GROUPS.indexOf(ga) - MUSCLE_GROUPS.indexOf(gb);
    });
  }, [exercises, q]);

  const exactMatch = exercises.some((e) => normalize(e.name) === q);

  const close = () => {
    setQuery('');
    onClose();
  };

  const create = () => {
    startTransition(async () => {
      const result = await createExerciseAction({ name: query.trim(), muscleGroup: group });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(`Ejercicio «${result.data.name}» creado`);
      onCreated(result.data);
      onPick(result.data);
      setQuery('');
    });
  };

  return (
    <Sheet open={open} onClose={close} title="Añadir ejercicio">
      <div className="relative mb-4">
        <SearchIcon className="text-muted pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2" />
        <input
          type="search"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar o crear ejercicio"
          aria-label="Buscar ejercicio"
          className={`${inputClass} pl-10`}
        />
      </div>

      {q && !exactMatch ? (
        <div className="border-border mb-4 flex flex-col gap-3 rounded-2xl border border-dashed p-3">
          <p className="text-sm">
            Crear <strong>«{query.trim()}»</strong>
          </p>
          <SelectField
            label="Grupo muscular"
            value={group}
            onChange={(e) => setGroup(e.target.value as MuscleGroup)}
          >
            {MUSCLE_GROUPS.map((g) => (
              <option key={g} value={g}>
                {MUSCLE_GROUP_LABELS[g]}
              </option>
            ))}
          </SelectField>
          <Button onClick={create} disabled={pending}>
            <PlusIcon className="size-5" /> {pending ? 'Creando…' : 'Crear y añadir'}
          </Button>
        </div>
      ) : null}

      {groups.length === 0 && !q ? (
        <p className="text-muted text-sm">Todavía no tienes ejercicios.</p>
      ) : null}

      <div className="flex flex-col gap-5">
        {groups.map(([g, list]) => (
          <section key={g} aria-label={MUSCLE_GROUP_LABELS[g]}>
            <h3 className="text-muted mb-1.5 text-xs font-semibold tracking-wide uppercase">
              {MUSCLE_GROUP_LABELS[g]}
            </h3>
            <ul className="border-border overflow-hidden rounded-2xl border">
              {list.map((e) => (
                <li key={e.id} className="border-border border-b last:border-b-0">
                  <button
                    type="button"
                    onClick={() => {
                      onPick(e);
                      setQuery('');
                    }}
                    className="hover:bg-surface-2 press-surface flex min-h-12 w-full items-center justify-between gap-3 px-3 text-left"
                  >
                    <span>{e.name}</span>
                    {e.lastUsed ? (
                      <span className="text-muted shrink-0 text-xs">
                        {formatShortDate(e.lastUsed, currentYear)}
                      </span>
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Sheet>
  );
}
