'use client';

import { useState, useTransition } from 'react';
import { PASSWORD_MIN_LENGTH } from '@/modules/identity';
import { Button } from '@/ui/Button';
import { TextField } from '@/ui/Field';
import { useToast } from '@/ui/Toast';
import { changePasswordAction } from '../actions';

export function PasswordForm() {
  const toast = useToast();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();

  const submit = () =>
    start(async () => {
      if (next !== repeat) return setErrors({ repeat: 'Las contraseñas no coinciden' });
      const r = await changePasswordAction({ currentPassword: current, newPassword: next });
      if (!r.ok) {
        setErrors({
          ...(r.field ? { [r.field]: r.error } : {}),
          ...('fieldErrors' in r ? r.fieldErrors : {}),
        });
        return void toast.error(r.error);
      }
      setErrors({});
      setCurrent('');
      setNext('');
      setRepeat('');
      toast.success('Contraseña cambiada. Se cerraron las demás sesiones.');
    });

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <TextField
        label="Contraseña actual"
        type="password"
        autoComplete="current-password"
        value={current}
        error={errors.currentPassword}
        onChange={(e) => setCurrent(e.target.value)}
      />
      <TextField
        label="Nueva contraseña"
        type="password"
        autoComplete="new-password"
        minLength={PASSWORD_MIN_LENGTH}
        value={next}
        error={errors.newPassword}
        hint={`Mínimo ${PASSWORD_MIN_LENGTH} caracteres.`}
        onChange={(e) => setNext(e.target.value)}
      />
      <TextField
        label="Repite la nueva contraseña"
        type="password"
        autoComplete="new-password"
        value={repeat}
        error={errors.repeat}
        onChange={(e) => setRepeat(e.target.value)}
      />
      <Button type="submit" disabled={pending || !current || !next} className="self-start">
        {pending ? 'Cambiando…' : 'Cambiar contraseña'}
      </Button>
    </form>
  );
}
