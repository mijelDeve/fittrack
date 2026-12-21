'use client';

import { Button } from '@/ui/Button';

export default function AppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div
      role="alert"
      className="border-border bg-surface flex flex-col items-center gap-3 rounded-2xl border px-4 py-10 text-center"
    >
      <p className="text-lg font-semibold">Algo ha fallado</p>
      <p className="text-muted max-w-sm text-sm">
        No pudimos cargar esta pantalla. Revisa tu conexión e inténtalo de nuevo.
      </p>
      <Button onClick={reset}>Reintentar</Button>
    </div>
  );
}
