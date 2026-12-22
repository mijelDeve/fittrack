'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import {
  breaksRecord,
  type ExerciseDto,
  type ExerciseHistoryDto,
  type RoutineDto,
  type WorkoutDto,
} from '@/modules/training';
import { Button } from '@/ui/Button';
import { cn } from '@/ui/cn';
import { ConfirmSheet } from '@/ui/ConfirmSheet';
import { TextAreaField, TextField } from '@/ui/Field';
import { formatNumber } from '@/ui/format';
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ClipboardIcon,
  CopyIcon,
  PlusIcon,
  TrashIcon,
} from '@/ui/icons';
import { useToast } from '@/ui/Toast';
import {
  createRoutineFromWorkoutAction,
  deleteWorkoutAction,
  exerciseHistoryAction,
  repeatWorkoutAction,
  saveWorkoutAction,
} from '../actions';
import {
  draftFromRoutine,
  draftFromWorkout,
  draftSignature,
  effectiveSet,
  emptyDraft,
  emptySet,
  lastTimeHint,
  newKey,
  previousSet,
  toPayload,
  type ExerciseDraft,
  type SetDraft,
  type WorkoutDraft,
} from './draft';
import { ExercisePicker } from './ExercisePicker';

interface WorkoutEditorProps {
  workout?: WorkoutDto;
  /** Entreno nuevo a partir de esta rutina. */
  routine?: RoutineDto;
  exercises: ExerciseDto[];
  initialHistory: Record<string, ExerciseHistoryDto>;
  today: string;
  unit: string;
}

const DRAFT_PREFIX = 'fittrack:workout-draft:';

export function WorkoutEditor({
  workout,
  routine,
  exercises: initialExercises,
  initialHistory,
  today,
  unit,
}: WorkoutEditorProps) {
  const router = useRouter();
  const toast = useToast();
  // Cada rutina tiene su propio borrador: empezar una no recupera el de otra
  const storageKey = DRAFT_PREFIX + (workout?.id ?? (routine ? `rutina-${routine.id}` : 'nuevo'));
  const initialDraft = useMemo(
    () =>
      workout
        ? draftFromWorkout(workout)
        : routine
          ? draftFromRoutine(routine, today)
          : emptyDraft(today),
    [workout, routine, today],
  );
  const initialSignature = useMemo(() => draftSignature(initialDraft), [initialDraft]);

  const [draft, setDraft] = useState<WorkoutDraft>(initialDraft);
  const [exercises, setExercises] = useState(initialExercises);
  const [history, setHistory] = useState(initialHistory);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [restored, setRestored] = useState(false);
  const [saving, startSaving] = useTransition();
  const [busy, startBusy] = useTransition();
  const hydrated = useRef(false);

  const names = useMemo(() => new Map(exercises.map((e) => [e.id, e.name])), [exercises]);
  const currentYear = Number(today.slice(0, 4));

  const loadHistory = useCallback(
    async (ids: string[]) => {
      const missing = ids.filter((id) => !(id in history));
      if (missing.length === 0) return;
      const r = await exerciseHistoryAction(missing, workout?.id);
      if (r.ok) setHistory((h) => ({ ...h, ...r.data }));
    },
    [history, workout?.id],
  );

  // Recupera el borrador autoguardado (solo en el cliente, tras hidratar)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const saved = JSON.parse(raw) as WorkoutDraft;
        if (draftSignature(saved) !== initialSignature && Array.isArray(saved.exercises)) {
          // eslint-disable-next-line react-hooks/set-state-in-effect -- sincroniza con localStorage al montar
          setDraft(saved);
          setRestored(true);
          void loadHistory(saved.exercises.map((e) => e.exerciseId));
        }
      }
    } catch {
      localStorage.removeItem(storageKey);
    }
    hydrated.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al montar
  }, [storageKey]);

  // Autoguardado del borrador
  useEffect(() => {
    if (!hydrated.current) return;
    const t = setTimeout(() => {
      if (draftSignature(draft) === initialSignature) localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey, JSON.stringify(draft));
    }, 300);
    return () => clearTimeout(t);
  }, [draft, initialSignature, storageKey]);

  const discardDraft = () => {
    localStorage.removeItem(storageKey);
    setDraft(initialDraft);
    setRestored(false);
  };

  const updateExercise = (key: string, fn: (e: ExerciseDraft) => ExerciseDraft) =>
    setDraft((d) => ({ ...d, exercises: d.exercises.map((e) => (e.key === key ? fn(e) : e)) }));

  const updateSet = (key: string, index: number, patch: Partial<SetDraft>) =>
    updateExercise(key, (e) => ({
      ...e,
      sets: e.sets.map((s, i) => (i === index ? { ...s, ...patch } : s)),
    }));

  const addSet = (key: string) =>
    updateExercise(key, (e) => {
      const last = e.sets.at(-1);
      return { ...e, sets: [...e.sets, last ? { ...last } : emptySet()] };
    });

  const removeSet = (key: string, index: number) =>
    updateExercise(key, (e) => ({ ...e, sets: e.sets.filter((_, i) => i !== index) }));

  const moveExercise = (index: number, delta: number) =>
    setDraft((d) => {
      const list = [...d.exercises];
      const target = index + delta;
      if (target < 0 || target >= list.length) return d;
      [list[index], list[target]] = [list[target]!, list[index]!];
      return { ...d, exercises: list };
    });

  const removeExercise = (key: string) =>
    setDraft((d) => ({ ...d, exercises: d.exercises.filter((e) => e.key !== key) }));

  const pickExercise = (exercise: ExerciseDto) => {
    setPickerOpen(false);
    setDraft((d) => ({
      ...d,
      exercises: [...d.exercises, { key: newKey(), exerciseId: exercise.id, sets: [emptySet()] }],
    }));
    void loadHistory([exercise.id]);
  };

  const save = () => {
    const payload = toPayload(draft, history, names);
    if (!payload.ok) {
      toast.error(payload.error);
      return;
    }
    startSaving(async () => {
      const r = await saveWorkoutAction(payload.payload, workout?.id);
      if (!r.ok) {
        toast.error(r.error);
        return;
      }
      localStorage.removeItem(storageKey);
      toast.success(workout ? 'Entreno actualizado' : 'Entreno guardado');
      if (workout) router.refresh();
      else router.replace(`/entrenos/${r.data.id}`);
    });
  };

  const repeat = () =>
    startBusy(async () => {
      const r = await repeatWorkoutAction(workout!.id);
      if (r && !r.ok) toast.error(r.error);
    });

  const saveAsRoutine = () =>
    startBusy(async () => {
      const r = await createRoutineFromWorkoutAction(workout!.id);
      if (r && !r.ok) toast.error(r.error);
    });

  const remove = () =>
    startBusy(async () => {
      const r = await deleteWorkoutAction(workout!.id);
      if (!r.ok) {
        toast.error(r.error);
        return;
      }
      localStorage.removeItem(storageKey);
      toast.success('Entreno eliminado');
      router.replace('/entrenos');
    });

  const dirty = draftSignature(draft) !== initialSignature;

  return (
    <div className="flex flex-col gap-4 pb-24">
      {restored ? (
        <div
          role="status"
          className="bg-accent-soft flex items-center justify-between gap-3 rounded-2xl px-4 py-2 text-sm"
        >
          <span>Recuperamos tu borrador sin guardar.</span>
          <Button variant="ghost" size="sm" onClick={discardDraft}>
            Descartar
          </Button>
        </div>
      ) : null}

      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-3">
        <TextField
          label="Fecha"
          type="date"
          value={draft.date}
          max="2200-12-31"
          onChange={(e) => setDraft((d) => ({ ...d, date: e.target.value }))}
        />
        <TextField
          label="Nombre"
          placeholder="Ej. Torso A"
          value={draft.name}
          maxLength={80}
          onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
        />
      </div>

      {draft.exercises.map((ex, index) => {
        const h = history[ex.exerciseId];
        const hint = lastTimeHint(h, unit, currentYear);
        const name = names.get(ex.exerciseId) ?? 'Ejercicio';
        return (
          <section
            key={ex.key}
            aria-label={name}
            className="border-border bg-surface rounded-2xl border"
          >
            <header className="flex items-start gap-1 px-4 pt-3">
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-lg font-semibold">{name}</h2>
                {ex.target ? (
                  <p className="text-accent text-sm font-medium">Objetivo: {ex.target}</p>
                ) : null}
                <p className="text-muted text-sm">{hint ?? 'Primera vez con este ejercicio'}</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Subir ${name}`}
                disabled={index === 0}
                onClick={() => moveExercise(index, -1)}
              >
                <ArrowUpIcon className="size-5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Bajar ${name}`}
                disabled={index === draft.exercises.length - 1}
                onClick={() => moveExercise(index, 1)}
              >
                <ArrowDownIcon className="size-5" />
              </Button>
              <Button
                variant="danger"
                size="icon"
                aria-label={`Quitar ${name}`}
                onClick={() => removeExercise(ex.key)}
              >
                <TrashIcon className="size-5" />
              </Button>
            </header>

            <table className="mt-2 w-full table-fixed text-center">
              <thead>
                <tr className="text-muted text-xs font-semibold uppercase">
                  <th scope="col" className="w-9 py-1">
                    #
                  </th>
                  <th scope="col">{unit}</th>
                  <th scope="col">Reps</th>
                  <th scope="col" className="w-[22%]">
                    RPE
                  </th>
                  <th scope="col" className="w-12">
                    <span className="sr-only">Eliminar</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {ex.sets.map((s, i) => {
                  const prev = previousSet(h, i);
                  const eff = effectiveSet(s, prev, ex.targetReps);
                  const pr =
                    eff.reps !== undefined &&
                    eff.weight !== undefined &&
                    !Number.isNaN(eff.reps) &&
                    !Number.isNaN(eff.weight)
                      ? breaksRecord({ reps: eff.reps, weight: eff.weight }, h?.record ?? null)
                      : null;
                  const isPr = pr?.weight || pr?.e1rm;
                  const label = `${name}, serie ${i + 1}`;
                  return (
                    <tr key={i} className="border-border border-t">
                      <td className="text-muted py-1.5 text-sm font-semibold">
                        {isPr ? (
                          <span
                            className="bg-warn text-bg rounded-md px-1 py-0.5 text-[10px] font-bold"
                            title={pr?.weight ? 'Récord de peso' : 'Récord de 1RM estimado'}
                          >
                            PR
                          </span>
                        ) : (
                          i + 1
                        )}
                      </td>
                      <td className="px-1 py-1.5">
                        <SetInput
                          label={`${label}: peso`}
                          value={s.weight}
                          placeholder={prev ? formatNumber(prev.weight, 2) : '0'}
                          onChange={(v) => updateSet(ex.key, i, { weight: v })}
                        />
                      </td>
                      <td className="px-1 py-1.5">
                        <SetInput
                          label={`${label}: repeticiones`}
                          value={s.reps}
                          placeholder={
                            prev ? String(prev.reps) : ex.targetReps ? String(ex.targetReps) : '0'
                          }
                          inputMode="numeric"
                          onChange={(v) => updateSet(ex.key, i, { reps: v })}
                        />
                      </td>
                      <td className="px-1 py-1.5">
                        <SetInput
                          label={`${label}: RPE`}
                          value={s.rpe}
                          placeholder={prev?.rpe != null ? formatNumber(prev.rpe) : '–'}
                          onChange={(v) => updateSet(ex.key, i, { rpe: v })}
                        />
                      </td>
                      <td>
                        <Button
                          variant="danger"
                          size="icon"
                          aria-label={`Eliminar ${label}`}
                          onClick={() => removeSet(ex.key, i)}
                        >
                          <TrashIcon className="size-5" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="px-2 pb-2">
              <Button
                variant="ghost"
                className="text-accent! w-full"
                aria-label={`Añadir serie a ${name}`}
                onClick={() => addSet(ex.key)}
              >
                <PlusIcon className="size-5" /> Serie
              </Button>
            </div>
          </section>
        );
      })}

      <Button
        variant="secondary"
        className="border-border min-h-14 border border-dashed"
        onClick={() => setPickerOpen(true)}
      >
        <PlusIcon className="size-5" /> Añadir ejercicio
      </Button>

      <TextAreaField
        label="Notas"
        value={draft.notes}
        maxLength={2000}
        placeholder="Sensaciones, molestias, descanso…"
        onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))}
      />

      {workout ? (
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={repeat} disabled={busy}>
            <CopyIcon className="size-5" /> Repetir entreno
          </Button>
          <Button variant="secondary" onClick={saveAsRoutine} disabled={busy || dirty}>
            <ClipboardIcon className="size-5" /> Guardar como rutina
          </Button>
          <Button variant="danger" onClick={() => setConfirmDelete(true)} disabled={busy}>
            <TrashIcon className="size-5" /> Eliminar
          </Button>
        </div>
      ) : null}

      <p className="text-muted text-xs">
        Si dejas un campo vacío se usa el valor de la última vez (el que ves en gris). El borrador
        se guarda solo en este dispositivo hasta que pulses «Guardar».
      </p>

      <div
        className={cn(
          'border-border bg-bg/95 fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-20 border-t px-4 py-2 backdrop-blur',
          'desk:sticky desk:bottom-4 desk:mx-0 desk:rounded-2xl desk:border desk:px-3',
        )}
      >
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <p className="text-muted flex-1 truncate text-sm" aria-live="polite">
            {dirty ? 'Cambios sin guardar' : workout ? 'Todo guardado' : ''}
          </p>
          <Button onClick={save} disabled={saving} className="min-w-32">
            {saving ? 'Guardando…' : 'Guardar'}
          </Button>
        </div>
      </div>

      <ExercisePicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        exercises={exercises}
        onPick={pickExercise}
        onCreated={(e) => setExercises((list) => [e, ...list])}
        currentYear={currentYear}
      />

      {workout ? (
        <ConfirmSheet
          open={confirmDelete}
          title="Eliminar entreno"
          message="Se borrará este entreno con todas sus series. No se puede deshacer."
          confirmLabel="Eliminar"
          danger
          pending={busy}
          onConfirm={remove}
          onClose={() => setConfirmDelete(false)}
        />
      ) : null}
    </div>
  );
}

function SetInput({
  label,
  value,
  placeholder,
  onChange,
  inputMode = 'decimal',
}: {
  label: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  inputMode?: 'decimal' | 'numeric';
}) {
  return (
    <input
      aria-label={label}
      inputMode={inputMode}
      autoComplete="off"
      enterKeyHint="next"
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ''))}
      onFocus={(e) => e.target.select()}
      className="tabular border-border bg-surface-2 placeholder:text-muted/60 focus:border-accent focus:bg-surface h-12 w-full rounded-xl border text-center text-lg font-semibold placeholder:font-normal focus:outline-none"
    />
  );
}
