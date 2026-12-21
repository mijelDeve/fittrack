'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { Button } from '@/ui/Button';
import { TextField } from '@/ui/Field';
import type { ActionResult } from '../_lib/action-result';

interface AuthFormProps {
  mode: 'login' | 'setup';
  action: (prev: ActionResult | null, form: FormData) => Promise<ActionResult>;
  alternate?: { href: string; label: string };
  minPasswordLength: number;
}

export function AuthForm({ mode, action, alternate, minPasswordLength }: AuthFormProps) {
  const [state, formAction, pending] = useActionState(action, null);
  // Controlado: React reinicia el formulario tras la acción y, si falla, no hay que volver a escribir el usuario
  const [username, setUsername] = useState('');
  const errors =
    state && !state.ok
      ? { ...state.fieldErrors, ...(state.field ? { [state.field]: state.error } : {}) }
      : {};
  const generalError =
    state && !state.ok && !state.field && !state.fieldErrors ? state.error : undefined;

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <TextField
        label="Usuario"
        name="username"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        autoComplete="username"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        required
        error={errors.username}
      />
      <TextField
        label="Contraseña"
        name="password"
        type="password"
        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
        required
        minLength={mode === 'setup' ? minPasswordLength : undefined}
        hint={mode === 'setup' ? `Mínimo ${minPasswordLength} caracteres` : undefined}
        error={errors.password}
      />
      {mode === 'setup' ? (
        <TextField
          label="Repite la contraseña"
          name="confirm"
          type="password"
          autoComplete="new-password"
          required
          error={errors.confirm}
        />
      ) : null}
      {generalError ? (
        <p role="alert" className="border-danger text-danger rounded-xl border px-3 py-2 text-sm">
          {generalError}
        </p>
      ) : null}
      <Button type="submit" disabled={pending} className="mt-2">
        {pending ? 'Un momento…' : mode === 'login' ? 'Entrar' : 'Crear cuenta'}
      </Button>
      {alternate ? (
        <Link
          href={alternate.href}
          className="text-accent text-center text-sm underline-offset-4 hover:underline"
        >
          {alternate.label}
        </Link>
      ) : null}
    </form>
  );
}
