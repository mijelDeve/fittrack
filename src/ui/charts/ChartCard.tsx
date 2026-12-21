import type { ReactNode } from 'react';

export interface TableColumn {
  key: string;
  label: string;
  align?: 'left' | 'right';
}

interface ChartCardProps {
  title: string;
  /** Cifra resumen grande arriba de la gráfica. */
  value?: ReactNode;
  caption?: ReactNode;
  empty?: boolean;
  emptyText?: string;
  table?: { columns: TableColumn[]; rows: Array<Record<string, ReactNode>> };
  children: ReactNode;
}

/** Tarjeta de gráfica con cifra resumen, estado vacío y tabla equivalente («Ver datos»). */
export function ChartCard({
  title,
  value,
  caption,
  empty,
  emptyText,
  table,
  children,
}: ChartCardProps) {
  return (
    <section className="border-border bg-surface rounded-2xl border p-4" aria-label={title}>
      <h2 className="text-muted text-sm font-medium">{title}</h2>
      {value !== undefined ? <p className="tabular mt-1 text-2xl font-bold">{value}</p> : null}
      {caption ? <p className="tabular text-muted text-sm">{caption}</p> : null}
      <div className="mt-3">
        {empty ? (
          <div className="border-border flex h-40 flex-col items-center justify-center gap-1 rounded-xl border border-dashed px-4 text-center">
            <p className="font-medium">Todavía no hay datos</p>
            <p className="text-muted text-sm">
              {emptyText ?? 'Aparecerán aquí cuando registres en este periodo.'}
            </p>
          </div>
        ) : (
          children
        )}
      </div>
      {!empty && table && table.rows.length > 0 ? (
        <details className="group mt-3">
          <summary className="text-accent flex min-h-11 cursor-pointer items-center text-sm font-medium select-none">
            <span className="group-open:hidden">Ver datos</span>
            <span className="hidden group-open:inline">Ocultar datos</span>
          </summary>
          <div className="border-border max-h-72 overflow-auto rounded-xl border">
            <table className="tabular w-full text-sm">
              <caption className="sr-only">{title}</caption>
              <thead className="bg-surface-2 sticky top-0">
                <tr>
                  {table.columns.map((c) => (
                    <th
                      key={c.key}
                      scope="col"
                      className={`px-3 py-2 font-medium ${c.align === 'right' ? 'text-right' : 'text-left'}`}
                    >
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row, i) => (
                  <tr key={i} className="border-border border-t">
                    {table.columns.map((c) => (
                      <td
                        key={c.key}
                        className={`px-3 py-1.5 ${c.align === 'right' ? 'text-right' : ''}`}
                      >
                        {row[c.key]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      ) : null}
    </section>
  );
}
