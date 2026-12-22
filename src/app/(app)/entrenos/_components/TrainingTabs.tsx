import Link from 'next/link';
import { cn } from '@/ui/cn';

const TABS = [
  { key: 'historial', href: '/entrenos', label: 'Historial' },
  { key: 'rutinas', href: '/entrenos/rutinas', label: 'Rutinas' },
] as const;

/** Pestañas de la sección Entrenos: historial de sesiones y rutinas (plantillas). */
export function TrainingTabs({ current }: { current: (typeof TABS)[number]['key'] }) {
  return (
    <nav aria-label="Secciones de entrenos" className="mb-4">
      <ul className="bg-surface-2 grid grid-cols-2 gap-1 rounded-xl p-1">
        {TABS.map((tab) => {
          const active = tab.key === current;
          return (
            <li key={tab.key}>
              <Link
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'pressable flex min-h-11 items-center justify-center rounded-lg text-sm font-semibold',
                  active ? 'bg-surface text-text shadow-sm' : 'text-muted hover:text-text',
                )}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
