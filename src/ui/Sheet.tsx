'use client';

import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { cn } from './cn';
import { useKeyboardInset } from './useKeyboardInset';
import { useSwipeToDismiss } from './useSwipeToDismiss';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}

const DESKTOP_QUERY = '(min-width: 56.25rem)';
const DRAWER_EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
/** Igual que `backdrop:bg-black/55`. */
const BACKDROP = 'rgb(0 0 0 / 0.55)';

/**
 * Bottom sheet en móvil y diálogo centrado en escritorio (≥ 900 px). Usa <dialog> nativo: foco
 * atrapado y Esc. En móvil se cierra también deslizando la cabecera hacia abajo.
 */
export function Sheet({ open, onClose, title, children, footer, className }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const closingRef = useRef(false);
  // Sigue montado mientras dura la animación de salida
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  // Cada apertura monta el contenido de cero, aunque se reabra durante la salida de la anterior
  const [session, setSession] = useState({ open, id: 0 });
  if (open !== session.open) setSession({ open, id: open ? session.id + 1 : session.id });

  // Durante la salida muestra lo último que tenía: muchos usos vacían el contenido al cerrar
  const [last, setLast] = useState<{ children: ReactNode; footer: ReactNode }>({
    children,
    footer,
  });
  if (open && (last.children !== children || last.footer !== footer)) {
    setLast({ children, footer });
  }
  const shownChildren = open ? children : last.children;
  const shownFooter = open ? footer : last.footer;

  const { inset, height } = useKeyboardInset(open);
  const swipe = useSwipeToDismiss(ref, onClose);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open) {
      // Si se reabre durante la salida, corta la animación y vuelve a ser modal
      if (closingRef.current) {
        closingRef.current = false;
        dialog.getAnimations().forEach((a) => a.cancel());
        dialog.close();
        dialog.inert = false;
        dialog.style.transform = '';
        dialog.style.transition = '';
        dialog.style.pointerEvents = '';
      }
      if (!dialog.open) dialog.showModal();
      return;
    }
    if (!dialog.open) return;

    const finish = () => {
      if (!closingRef.current) return;
      closingRef.current = false;
      dialog.close();
      dialog.inert = false;
      dialog.style.transform = '';
      dialog.style.transition = '';
      dialog.style.pointerEvents = '';
      setMounted(false);
    };

    // Deja de ser modal ya: la página vuelve a responder (y recupera el foco) sin esperar a la
    // animación de salida. El panel sigue visible, inerte y sin capturar toques, mientras sale.
    const from = getComputedStyle(dialog).transform;
    dialog.close();
    closingRef.current = true;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish();
      return;
    }
    dialog.inert = true;
    dialog.style.pointerEvents = 'none';
    dialog.show();

    // Sale más rápido de lo que entra. Si se estaba arrastrando, parte de donde está el dedo.
    // El fondo oscuro de la versión modal se imita con una sombra que se desvanece.
    const desktop = window.matchMedia(DESKTOP_QUERY).matches;
    const shade = [
      { boxShadow: `0 0 0 100vmax ${BACKDROP}` },
      { boxShadow: '0 0 0 100vmax transparent' },
    ];
    const animation = desktop
      ? dialog.animate(
          [
            { opacity: 1, transform: 'scale(1)' },
            { opacity: 0, transform: 'scale(0.97)' },
          ],
          { duration: 120, easing: 'ease-out' },
        )
      : dialog.animate(
          [
            { ...shade[0], transform: from === 'none' ? 'translateY(0)' : from },
            { ...shade[1], transform: 'translateY(100%)' },
          ],
          { duration: 200, easing: DRAWER_EASE },
        );
    animation.onfinish = finish;
    animation.oncancel = finish;
  }, [open]);

  const style = {
    // iOS: el teclado no reduce el viewport, así que el panel se sube por encima de él
    ...(inset > 0 && { bottom: `${inset}px` }),
    ...(height !== null && { '--visible-height': `${height}px` }),
  } as CSSProperties;

  return (
    <dialog
      ref={ref}
      aria-label={title}
      style={style}
      onClose={() => {
        // Solo cierres nativos: los close() internos de la animación llegan aquí con el
        // diálogo ya reabierto o con el padre ya cerrado
        if (open && !ref.current?.open) onClose();
      }}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={cn(
        'border-border bg-surface text-text fixed inset-x-0 top-auto bottom-0 m-0 flex h-auto max-h-[calc(var(--visible-height,100dvh)*0.92)] w-full max-w-none flex-col rounded-t-3xl border-0 border-t p-0',
        'backdrop:bg-black/55 open:animate-[sheet-in_300ms_var(--ease-drawer)] open:backdrop:animate-[fade-in_300ms_ease]',
        'desk:inset-0 desk:m-auto desk:h-fit desk:max-h-[85dvh] desk:max-w-lg desk:rounded-2xl desk:border desk:open:animate-[dialog-in_160ms_var(--ease-snappy)] desk:open:backdrop:animate-[fade-in_160ms_ease]',
        !mounted && 'hidden',
        className,
      )}
    >
      {mounted ? (
        <>
          {/* Móvil: la cabecera es la zona de arrastre para cerrar deslizando hacia abajo */}
          <div
            {...swipe}
            className="border-border desk:touch-auto desk:select-auto flex shrink-0 touch-none items-center justify-between gap-2 border-b px-4 pt-4 pb-3 select-none"
          >
            <div
              aria-hidden
              className="bg-border desk:hidden absolute top-1.5 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full"
            />
            <h2 className="text-lg font-semibold">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              className="text-muted hover:bg-surface-2 pressable active:bg-surface-2 -mr-2 inline-flex size-11 items-center justify-center rounded-xl"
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
            <Fragment key={session.id}>{shownChildren}</Fragment>
          </div>
          {shownFooter ? (
            <div className="border-border shrink-0 border-t px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <Fragment key={session.id}>{shownFooter}</Fragment>
            </div>
          ) : null}
        </>
      ) : null}
    </dialog>
  );
}
