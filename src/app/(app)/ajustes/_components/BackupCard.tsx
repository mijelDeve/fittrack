'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import { buttonClass } from '@/ui/Button';
import { ConfirmSheet } from '@/ui/ConfirmSheet';
import { useToast } from '@/ui/Toast';

export function BackupCard() {
  const toast = useToast();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [pending, start] = useTransition();

  const reset = () => {
    setFile(null);
    if (input.current) input.current.value = '';
  };

  const runImport = () =>
    start(async () => {
      if (!file) return;
      try {
        const res = await fetch('/api/backup/import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: await file.text(),
        });
        const body = (await res.json().catch(() => ({}))) as {
          error?: string;
          summary?: { workouts: number; routines?: number; foodLog: number };
        };
        if (!res.ok) return void toast.error(body.error ?? 'No se pudo importar el respaldo');
        toast.success(
          `Respaldo importado: ${body.summary?.workouts ?? 0} entrenos, ${body.summary?.routines ?? 0} rutinas y ${body.summary?.foodLog ?? 0} comidas`,
        );
        router.refresh();
      } catch {
        toast.error('No se pudo importar el respaldo');
      } finally {
        reset();
      }
    });

  return (
    <div className="flex flex-col gap-3">
      <p className="text-muted text-sm">
        Descarga todos tus datos en un archivo JSON. Al importar un respaldo se{' '}
        <strong className="text-text">reemplazan</strong> tus datos actuales.
      </p>
      <div className="flex flex-wrap gap-2">
        <a href="/api/backup/export" download className={buttonClass('secondary')}>
          Exportar datos
        </a>
        <label
          className={buttonClass(
            'secondary',
            'md',
            'focus-within:outline-accent cursor-pointer focus-within:outline-2',
          )}
        >
          Importar respaldo
          <input
            ref={input}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </label>
      </div>
      <ConfirmSheet
        open={file !== null}
        title="¿Reemplazar tus datos?"
        message={`Se borrarán tus entrenos, comidas, pesos, ejercicios, alimentos y objetivos actuales y se cargarán los de «${file?.name ?? ''}». Esto no se puede deshacer.`}
        confirmLabel={pending ? 'Importando…' : 'Reemplazar datos'}
        danger
        pending={pending}
        onConfirm={runImport}
        onClose={reset}
      />
    </div>
  );
}
