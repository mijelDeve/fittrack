'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from './cn';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}

/** Bottom sheet en móvil y diálogo centrado en escritorio (≥ 900 px). Usa <dialog> nativo: foco atrapado y Esc. */
export function Sheet({ open, onClose, title, children, footer, className }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={cn(
        'border-border bg-surface text-text fixed inset-x-0 top-auto bottom-0 m-0 flex h-auto max-h-[92dvh] w-full max-w-none flex-col rounded-t-3xl border p-0',
        'backdrop:bg-black/55 open:animate-[sheet-in_220ms_cubic-bezier(.2,.8,.2,1)]',
        'desk:inset-0 desk:m-auto desk:h-fit desk:max-h-[85dvh] desk:max-w-lg desk:rounded-2xl desk:open:animate-[dialog-in_160ms_ease-out]',
        !open && 'hidden',
        className,
      )}
    >
      {open ? (
        <>
          <div className="border-border flex shrink-0 items-center justify-between gap-2 border-b px-4 py-3">
            <div
              aria-hidden
              className="bg-border desk:hidden absolute top-1.5 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full"
            />
            <h2 className="text-lg font-semibold">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              className="text-muted hover:bg-surface-2 -mr-2 inline-flex size-11 items-center justify-center rounded-xl"
              aria-label="Cerrar"
            >
              <svg
                viewBox="0 0 24 24"
                className="size-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden
              >
                <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          {/* flex-auto + min-h-0: toma la altura de su contenido y hace scroll si no cabe. Con flex-1 (base 0 %)
              algunos navegadores móviles colapsaban esta zona y solo se veían la cabecera y el pie. */}
          <div className="min-h-0 flex-auto overflow-y-auto overscroll-contain px-4 py-4">
            {children}
          </div>
          {footer ? (
            <div className="border-border shrink-0 border-t px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              {footer}
            </div>
          ) : null}
        </>
      ) : null}
    </dialog>
  );
}
