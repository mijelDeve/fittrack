'use client';

import { useState } from 'react';
import { inputClass } from '@/ui/Field';

interface ManagedListProps<T extends { id: string }> {
  items: T[];
  searchLabel: string;
  empty: string;
  render: (item: T) => { title: string; detail: string };
  onSelect: (item: T) => void;
}

/** Lista con buscador para gestionar catálogos (ejercicios, alimentos). */
export function ManagedList<T extends { id: string }>({
  items,
  searchLabel,
  empty,
  render,
  onSelect,
}: ManagedListProps<T>) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLocaleLowerCase('es');
  const visible = q
    ? items.filter((i) => render(i).title.toLocaleLowerCase('es').includes(q))
    : items;
  if (items.length === 0) return <p className="text-muted text-sm">{empty}</p>;
  return (
    <div className="flex flex-col gap-2">
      <input
        type="search"
        aria-label={searchLabel}
        placeholder={`${searchLabel}…`}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className={inputClass}
      />
      <ul className="divide-border border-border max-h-80 divide-y overflow-y-auto rounded-xl border">
        {visible.map((item) => {
          const { title, detail } = render(item);
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onSelect(item)}
                className="hover:bg-surface-2 focus-visible:bg-surface-2 press-surface flex min-h-12 w-full flex-col items-start justify-center px-3 py-2 text-left"
              >
                <span className="font-medium">{title}</span>
                <span className="tabular text-muted text-sm">{detail}</span>
              </button>
            </li>
          );
        })}
        {visible.length === 0 ? (
          <li className="text-muted px-3 py-3 text-sm">Sin resultados</li>
        ) : null}
      </ul>
    </div>
  );
}
