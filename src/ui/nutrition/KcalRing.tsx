import { formatNumber } from '../format';

/** Anillo de kcal: consumidas / objetivo, con las restantes en el centro. */
export function KcalRing({
  consumed,
  goal,
  size = 148,
}: {
  consumed: number;
  goal: number;
  size?: number;
}) {
  const stroke = 12;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const ratio = goal > 0 ? consumed / goal : 0;
  const over = ratio > 1;
  const remaining = Math.round(goal - consumed);
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        aria-hidden
        className="-rotate-90"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--surface-2)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={over ? 'var(--warn)' : 'var(--accent)'}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(1, ratio))}
          className="transition-[stroke-dashoffset] duration-500"
        />
      </svg>
      <div
        className="absolute inset-0 flex flex-col items-center justify-center text-center"
        role="img"
        aria-label={`${Math.round(consumed)} de ${goal} kcal`}
      >
        <span className="tabular text-2xl leading-none font-bold">
          {formatNumber(Math.abs(remaining), 0)}
        </span>
        <span className={over ? 'text-warn text-xs font-medium' : 'text-muted text-xs'}>
          {over ? 'kcal de más' : 'kcal restantes'}
        </span>
      </div>
    </div>
  );
}
