'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button, buttonClass } from '@/ui/Button';
import { AppleIcon, DumbbellIcon, ScaleIcon } from '@/ui/icons';
import { WeightSheet } from './WeightSheet';

export function QuickActions({
  today,
  unit,
  lastWeight,
}: {
  today: string;
  unit: string;
  lastWeight?: number;
}) {
  const [weightOpen, setWeightOpen] = useState(false);
  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        <Link
          href="/entrenos/nuevo"
          className={buttonClass('secondary', 'md', 'min-h-20 flex-col gap-1 text-center text-sm')}
        >
          <DumbbellIcon className="text-accent size-6" /> Nuevo entreno
        </Link>
        <Link
          href="/nutricion"
          className={buttonClass('secondary', 'md', 'min-h-20 flex-col gap-1 text-center text-sm')}
        >
          <AppleIcon className="text-accent size-6" /> Añadir comida
        </Link>
        <Button
          variant="secondary"
          className="min-h-20 flex-col gap-1 text-center text-sm"
          onClick={() => setWeightOpen(true)}
        >
          <ScaleIcon className="text-accent size-6" /> Registrar peso
        </Button>
      </div>
      <WeightSheet
        open={weightOpen}
        onClose={() => setWeightOpen(false)}
        today={today}
        unit={unit}
        lastWeight={lastWeight}
      />
    </>
  );
}
