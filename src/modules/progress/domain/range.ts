import type { DateOnly } from '@/shared/domain/DateOnly';

export const RANGE_KEYS = ['1M', '3M', '6M', '1A', 'TODO'] as const;
export type RangeKey = (typeof RANGE_KEYS)[number];
export type Bucket = 'day' | 'week';

const DAYS: Record<Exclude<RangeKey, 'TODO'>, number> = {
  '1M': 30,
  '3M': 91,
  '6M': 182,
  '1A': 365,
};

/** Para rangos de más de 120 días se agrega por semana. */
export const WEEKLY_THRESHOLD_DAYS = 120;

export function isRangeKey(value: string): value is RangeKey {
  return (RANGE_KEYS as readonly string[]).includes(value);
}

export interface ResolvedRange {
  key: RangeKey;
  from: DateOnly;
  to: DateOnly;
  bucket: Bucket;
}

export function resolveRange(
  key: RangeKey,
  today: DateOnly,
  earliest: DateOnly | null,
): ResolvedRange {
  let from: DateOnly;
  if (key === 'TODO') {
    const minimum = today.addDays(-29);
    from = earliest && earliest.compare(minimum) < 0 ? earliest : minimum;
  } else {
    from = today.addDays(-(DAYS[key] - 1));
  }
  const days = today.daysSince(from) + 1;
  return { key, from, to: today, bucket: days > WEEKLY_THRESHOLD_DAYS ? 'week' : 'day' };
}
