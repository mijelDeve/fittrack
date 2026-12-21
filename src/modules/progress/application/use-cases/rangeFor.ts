import type { Clock } from '@/shared/application/ports/Clock';
import type { UserId } from '@/shared/domain/UserId';
import { isRangeKey, resolveRange, type ResolvedRange } from '../../domain/range';
import type { RangeDto } from '../dto';
import type { ChartQueries } from '../ports/ProgressQueries';

export async function rangeFor(
  deps: { queries: ChartQueries; clock: Clock },
  userId: UserId,
  key: string,
): Promise<ResolvedRange> {
  const rangeKey = isRangeKey(key) ? key : '3M';
  const earliest = rangeKey === 'TODO' ? await deps.queries.earliestDate(userId) : null;
  return resolveRange(rangeKey, deps.clock.today(), earliest);
}

export const toRangeDto = (r: ResolvedRange): RangeDto => ({
  key: r.key,
  from: r.from.value,
  to: r.to.value,
  bucket: r.bucket,
});
