'use client';

import { useMemo, useState, useTransition } from 'react';
import {
  MUSCLE_GROUP_LABELS,
  MUSCLE_GROUPS,
  type ExerciseDto,
  type MuscleGroup,
} from '@/modules/training';
import { Button } from '@/ui/Button';
import { ConfirmSheet } from '@/ui/ConfirmSheet';
import { SelectField, TextField } from '@/ui/Field';
import { Sheet } from '@/ui/Sheet';
import { useToast } from '@/ui/Toast';
import { deleteExerciseAction, updateExerciseAction } from '../actions';
import { ManagedList } from './ManagedList';

export function ExerciseManager({ exercises }: { exercises: ExerciseDto[] }) {
  const [editing, setEditing] = useState<ExerciseDto | null>(null);
  const sorted = useMemo(
    () => [...exercises].sort((a, b) => a.name.localeCompare(b.name, 'es')),
    [exercises],
  );
  return (
    <>
      <ManagedList
        items={sorted}
        searchLabel="Buscar ejercicio"
        empty="No tienes ejercicios. Créalos desde el editor de entrenos."
        render={(e) => ({
          title: e.name,
          detail: `${MUSCLE_GROUP_LABELS[e.muscleGroup]}${e.setCount > 0 ? ` · ${e.setCount} series` : ''}`,
        })}
        onSelect={setEditing}
      />
      {editing ? (
        <ExerciseSheet key={editing.id} exercise={editing} onClose={() => setEditing(null)} />
      ) : null}
    </>
  );
}

function ExerciseSheet({ exercise, onClose }: { exercise: ExerciseDto; onClose: () => void }) {
  const toast = useToast();
  const [name, setName] = useState(exercise.name);
  const [group, setGroup] = useState<MuscleGroup>(exercise.muscleGroup);
  const [error, setError] = useState<string>();
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();

  const save = () =>
    start(async () => {
      const r = await updateExerciseAction(exercise.id, { name, muscleGroup: group });
      if (!r.ok) {
        setError(r.error);
        return;
      }
      toast.success('Ejercicio actualizado');
      onClose();
    });
  const remove = () =>
    start(async () => {
      const r = await deleteExerciseAction(exercise.id);
      if (!r.ok) return void toast.error(r.error);
      toast.success('Ejercicio eliminado');
      onClose();
    });

  return (
    <>
      <Sheet
        // Sigue abierto debajo de la confirmación (los diálogos modales se apilan)
        open
        onClose={onClose}
        title="Editar ejercicio"
        footer={
          <div className="flex gap-2">
            <Button variant="danger" onClick={() => setConfirming(true)} disabled={pending}>
              Eliminar
            </Button>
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
            error={error}
            onChange={(e) => setName(e.target.value)}
            maxLength={100}
          />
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
        </form>
      </Sheet>
      <ConfirmSheet
        open={confirming}
        title={`¿Eliminar «${exercise.name}»?`}
        message={
          exercise.setCount > 0
            ? `Tiene historial: se borrarán también sus ${exercise.setCount} series de tus entrenos. Esto no se puede deshacer.`
            : 'No tiene series registradas.'
        }
        confirmLabel="Eliminar"
        danger
        pending={pending}
        onConfirm={remove}
        onClose={() => setConfirming(false)}
      />
    </>
  );
}
