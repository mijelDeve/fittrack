'use client';

import { Button } from './Button';
import { Sheet } from './Sheet';

interface ConfirmSheetProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  pending?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmSheet({
  open,
  title,
  message,
  confirmLabel = 'Confirmar',
  danger,
  pending,
  onConfirm,
  onClose,
}: ConfirmSheetProps) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            className={danger ? 'bg-danger flex-1 text-white hover:opacity-90' : 'flex-1'}
            onClick={onConfirm}
            disabled={pending}
          >
            {pending ? 'Un momento…' : confirmLabel}
          </Button>
        </div>
      }
    >
      <p className="text-muted">{message}</p>
    </Sheet>
  );
}
