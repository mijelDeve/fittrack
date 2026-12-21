import type { ReactNode } from 'react';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-5 py-10">
      <div className="mb-8 text-center">
        <p className="text-3xl font-bold tracking-tight">
          Fit<span className="text-accent">Track</span>
        </p>
        <p className="text-muted mt-1 text-sm">Entreno, comida y progreso</p>
      </div>
      {children}
    </main>
  );
}
