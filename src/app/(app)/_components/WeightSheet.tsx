'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Button } from '@/ui/Button';
import { TextField } from '@/ui/Field';
import { parseDecimal } from '@/ui/format';
import { Sheet } from '@/ui/Sheet';
import { useToast } from '@/ui/Toast';
import { recordBodyWeightAction } from '../_lib/body-weight-actions';

interface WeightSheetProps {
  open: boolean;
  onClose: () => void;
  today: string;
  unit: string;
  lastWeight?: number;
}

export function WeightSheet({ open, onClose, today, unit, lastWeight }: WeightSheetProps) {
  return (
    <Sheet open={open} onClose={onClose} title="Registrar peso">
      {open ? (
        <WeightForm today={today} unit={unit} lastWeight={lastWeight} onDone={onClose} />
      ) : null}
    </Sheet>
  );
}

function WeightForm({
  today,
  unit,
  lastWeight,
  onDone,
}: {
  today: string;
  unit: string;
  lastWeight?: number;
  onDone: () => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const [date, setDate] = useState(today);
  const [weight, setWeight] = useState('');
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  const submit = () => {
    const w = parseDecimal(weight);
    if (w === undefined || Number.isNaN(w)) return setError('Escribe tu peso');
    start(async () => {
      const r = await recordBodyWeightAction({ date, weight: w });
      if (!r.ok) {
        setError(r.error);
        return;
      }
      toast.success('Peso registrado');
      onDone();
      router.refresh();
    });
  };

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <TextField
        label={`Peso (${unit})`}
        inputMode="decimal"
        autoFocus
        value={weight}
        placeholder={lastWeight !== undefined ? String(lastWeight) : undefined}
        error={error}
        onChange={(e) => {
          setWeight(e.target.value);
          setError(undefined);
        }}
      />
      <TextField
        label="Fecha"
        type="date"
        value={date}
        max={today}
        onChange={(e) => setDate(e.target.value)}
        hint="Si ya había un peso ese día, se sustituye."
      />
      <Button type="submit" disabled={pending}>
        {pending ? 'Guardando…' : 'Guardar peso'}
      </Button>
    </form>
  );
}
