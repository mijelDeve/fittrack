'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/ui/cn';
import { AppleIcon, ChartIcon, DumbbellIcon, HomeIcon, SettingsIcon } from '@/ui/icons';

const tabs = [
  { href: '/', label: 'Inicio', Icon: HomeIcon },
  { href: '/entrenos', label: 'Entrenos', Icon: DumbbellIcon },
  { href: '/nutricion', label: 'Nutrición', Icon: AppleIcon },
  { href: '/progreso', label: 'Progreso', Icon: ChartIcon },
  { href: '/ajustes', label: 'Ajustes', Icon: SettingsIcon },
];

export function AppNav({ username }: { username: string }) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  return (
    <nav
      aria-label="Principal"
      className={cn(
        'border-border bg-surface/95 pb-safe fixed inset-x-0 bottom-0 z-30 border-t backdrop-blur',
        'desk:inset-y-0 desk:right-auto desk:w-60 desk:border-t-0 desk:border-r desk:pb-0',
      )}
    >
      <div className="desk:block hidden px-5 pt-6 pb-8">
        <p className="text-xl font-bold tracking-tight">
          Fit<span className="text-accent">Track</span>
        </p>
        <p className="text-muted mt-0.5 truncate text-sm">{username}</p>
      </div>
      <ul className="desk:flex desk:flex-col desk:gap-1 desk:px-3 grid grid-cols-5">
        {tabs.map(({ href, label, Icon }) => {
          const active = isActive(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'pressable flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium',
                  'desk:min-h-11 desk:flex-row desk:justify-start desk:gap-3 desk:rounded-xl desk:px-3 desk:text-sm',
                  active
                    ? 'text-accent desk:bg-accent-soft'
                    : 'text-muted hover:text-text desk:hover:bg-surface-2',
                )}
              >
                <Icon className="desk:size-5 size-6" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
