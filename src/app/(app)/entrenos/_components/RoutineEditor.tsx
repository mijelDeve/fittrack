'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState, useTransition } from 'react';
import {
  ROUTINE_MAX_EXERCISES,
  ROUTINE_MAX_SETS,
  ROUTINE_NAME_MAX,
  type ExerciseDto,
  type RoutineDto,
} from '@/modules/training';
import { Button, buttonClass } from '@/ui/Button';
import { cn } from '@/ui/cn';
import { ConfirmSheet } from '@/ui/ConfirmSheet';
import { TextAreaField, TextField } from '@/ui/Field';
import { ArrowDownIcon, ArrowUpIcon, MinusIcon, PlayIcon, PlusIcon, TrashIcon } from '@/ui/icons';
import { useToast } from '@/ui/Toast';
import { deleteRoutineAction, saveRoutineAction } from '../actions';
import { newKey } from './draft';
import { ExercisePicker } from './ExercisePicker';
import {
  DEFAULT_SETS,
  draftFromRoutine,
  emptyRoutineDraft,
  parseRepTarget,
  routineSignature,
  toRoutinePayload,
  type RoutineDraft,
  type RoutineExerciseDraft,
} from './routineDraft';

interface RoutineEditorProps {
  routine?: RoutineDto;
  exercises: ExerciseDto[];
  currentYear: number;
}

export function RoutineEditor({
  routine,
  exercises: initialExercises,
  currentYear,
}: RoutineEditorProps) {
  const router = useRouter();
  const toast = useToast();
  const initialDraft = useMemo(
    () => (routine ? draftFromRoutine(routine) : emptyRoutineDraft()),
    [routine],
  );
  const initialSignature = useMemo(() => routineSignature(initialDraft), [initialDraft]);
  const [draft, setDraft] = useState<RoutineDraft>(initialDraft);
  const [exercises, setExercises] = useState(initialExercises);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, startSaving] = useTransition();
  const [deleting, startDeleting] = useTransition();

  const names = useMemo(() => {
    const map = new Map(exercises.map((e) => [e.id, e.name]));
    // Ejercicios de la rutina que ya no están en el catálogo (no debería pasar, pero por si acaso)
    for (const e of routine?.exercises ?? [])
      if (!map.has(e.exerciseId)) map.set(e.exerciseId, e.name);
    return map;
  }, [exercises, routine]);
  const dirty = routineSignature(draft) !== initialSignature;

  const update = (key: string, patch: Partial<RoutineExerciseDraft>) =>
    setDraft((d) => ({
      ...d,
      exercises: d.exercises.map((e) => (e.key === key ? { ...e, ...patch } : e)),
    }));

  const move = (index: number, delta: number) =>
    setDraft((d) => {
      const list = [...d.exercises];
      const target = index + delta;
      if (target < 0 || target >= list.length) return d;
      [list[index], list[target]] = [list[target]!, list[index]!];
      return { ...d, exercises: list };
    });

  const remove = (key: string) =>
    setDraft((d) => ({ ...d, exercises: d.exercises.filter((e) => e.key !== key) }));

  const pick = (exercise: ExerciseDto) => {
    setPickerOpen(false);
    setDraft((d) => {
      // Por defecto copia el objetivo del último ejercicio añadido: suele repetirse
      const last = d.exercises.at(-1);
      return {
        ...d,
        exercises: [
          ...d.exercises,
          {
            key: newKey(),
            exerciseId: exercise.id,
            sets: last?.sets ?? DEFAULT_SETS,
            reps: last?.reps ?? '',
          },
        ],
      };
    });
  };

  const save = () => {
    const payload = toRoutinePayload(draft, names);
    if (!payload.ok) {
      toast.error(payload.error);
      return;
    }
    startSaving(async () => {
      const r = await saveRoutineAction(payload.payload, routine?.id);
      if (!r.ok) {
        toast.error(r.error);
        return;
      }
      toast.success(routine ? 'Rutina actualizada' : 'Rutina creada');
      if (routine) router.refresh();
      else router.replace(`/entrenos/rutinas/${r.data.id}`);
    });
  };

  const destroy = () =>
    startDeleting(async () => {
      const r = await deleteRoutineAction(routine!.id);
      if (!r.ok) {
        toast.error(r.error);
        return;
      }
      toast.success('Rutina eliminada');
      router.replace('/entrenos/rutinas');
    });

  const full = draft.exercises.length >= ROUTINE_MAX_EXERCISES;

  return (
    <div className="flex flex-col gap-4 pb-24">
      <TextField
        label="Nombre"
        placeholder="Ej. Torso A, Pierna, Full body"
        value={draft.name}
        maxLength={ROUTINE_NAME_MAX}
        onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
      />

      {draft.exercises.length === 0 ? (
        <p className="text-muted text-sm">
          Añade los ejercicios en el orden en que los haces. Para cada uno indica cuántas series y
          qué repeticiones buscas.
        </p>
      ) : null}

      <ol className="flex flex-col gap-3">
        {draft.exercises.map((ex, index) => {
          const name = names.get(ex.exerciseId) ?? 'Ejercicio';
          const reps = parseRepTarget(ex.reps);
          return (
            <li
              key={ex.key}
              aria-label={name}
              className="border-border bg-surface rounded-2xl border px-4 pt-3 pb-4"
            >
              <div className="flex items-start gap-1">
                <p className="min-w-0 flex-1 pt-2 text-lg font-semibold">
                  <span className="text-muted mr-2 text-sm font-semibold tabular-nums">
                    {index + 1}
                  </span>
                  {name}
                </p>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Subir ${name}`}
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                >
                  <ArrowUpIcon className="size-5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Bajar ${name}`}
                  disabled={index === draft.exercises.length - 1}
                  onClick={() => move(index, 1)}
                >
                  <ArrowDownIcon className="size-5" />
                </Button>
                <Button
                  variant="danger"
                  size="icon"
                  aria-label={`Quitar ${name}`}
                  onClick={() => remove(ex.key)}
                >
                  <TrashIcon className="size-5" />
                </Button>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <span className="text-muted text-sm font-medium" id={`${ex.key}-sets`}>
                    Series
                  </span>
                  <div
                    role="group"
                    aria-labelledby={`${ex.key}-sets`}
                    className="border-border bg-surface-2 flex h-12 items-center rounded-xl border"
                  >
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-full rounded-l-xl rounded-r-none"
                      aria-label={`Menos series de ${name}`}
                      disabled={ex.sets <= 1}
                      onClick={() => update(ex.key, { sets: ex.sets - 1 })}
                    >
                      <MinusIcon className="size-5" />
                    </Button>
                    <output
                      aria-live="polite"
                      aria-label={`Series de ${name}`}
                      className="flex-1 text-center text-lg font-semibold tabular-nums"
                    >
                      {ex.sets}
                    </output>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-full rounded-l-none rounded-r-xl"
                      aria-label={`Más series de ${name}`}
                      disabled={ex.sets >= ROUTINE_MAX_SETS}
                      onClick={() => update(ex.key, { sets: ex.sets + 1 })}
                    >
                      <PlusIcon className="size-5" />
                    </Button>
                  </div>
                </div>
                <TextField
                  label="Repeticiones"
                  aria-label={`Repeticiones de ${name}`}
                  placeholder="Ej. 8-12"
                  inputMode="text"
                  autoComplete="off"
                  enterKeyHint="done"
                  value={ex.reps}
                  maxLength={11}
                  error={reps.ok ? undefined : 'Usa «8» o «8-12»'}
                  className="h-12 text-center text-lg font-semibold"
                  onChange={(e) => update(ex.key, { reps: e.target.value })}
                />
              </div>
            </li>
          );
        })}
      </ol>

      <Button
        variant="secondary"
        className="border-border min-h-14 border border-dashed"
        disabled={full}
        onClick={() => setPickerOpen(true)}
      >
        <PlusIcon className="size-5" />
        {full ? `Máximo ${ROUTINE_MAX_EXERCISES} ejercicios` : 'Añadir ejercicio'}
      </Button>

      <TextAreaField
        label="Notas"
        value={draft.notes}
        maxLength={2000}
        placeholder="Descansos, tempo, progresión…"
        onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))}
      />

      {routine ? (
        <div className="flex flex-wrap gap-2">
          <Button variant="danger" onClick={() => setConfirmDelete(true)} disabled={deleting}>
            <TrashIcon className="size-5" /> Eliminar rutina
          </Button>
        </div>
      ) : null}

      <div
        className={cn(
          'border-border bg-bg/95 fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-20 border-t px-4 py-2 backdrop-blur',
          'desk:sticky desk:bottom-4 desk:mx-0 desk:rounded-2xl desk:border desk:px-3',
        )}
      >
        <div className="mx-auto flex max-w-3xl items-center gap-2">
          {routine && !dirty ? (
            <Link
              href={`/entrenos/nuevo?rutina=${routine.id}`}
              className={buttonClass('secondary', 'md', 'flex-1')}
            >
              <PlayIcon className="size-5" /> Empezar entreno
            </Link>
          ) : (
            <p className="text-muted flex-1 truncate text-sm" aria-live="polite">
              {dirty ? 'Cambios sin guardar' : ''}
            </p>
          )}
          <Button onClick={save} disabled={saving || (!!routine && !dirty)} className="min-w-28">
            {saving ? 'Guardando…' : routine && !dirty ? 'Guardado' : 'Guardar'}
          </Button>
        </div>
      </div>

      <ExercisePicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        exercises={exercises}
        onPick={pick}
        onCreated={(e) => setExercises((list) => [e, ...list])}
        currentYear={currentYear}
      />

      {routine ? (
        <ConfirmSheet
          open={confirmDelete}
          title="Eliminar rutina"
          message="Se borrará la plantilla. Los entrenos que ya hiciste con ella no cambian."
          confirmLabel="Eliminar"
          danger
          pending={deleting}
          onConfirm={destroy}
          onClose={() => setConfirmDelete(false)}
        />
      ) : null}
    </div>
  );
}
