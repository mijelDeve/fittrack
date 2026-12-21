import type { Clock } from '../../application/ports/Clock';
import { DateOnly } from '../../domain/DateOnly';

export class FixedClock implements Clock {
  constructor(
    private current: Date = new Date('2026-12-21T12:00:00Z'),
    private day: string = '2026-12-21',
  ) {}
  now(): Date {
    return this.current;
  }
  today(): DateOnly {
    return DateOnly.unsafe(this.day);
  }
  set(now: Date, day: string) {
    this.current = now;
    this.day = day;
  }
  advance(ms: number) {
    this.current = new Date(this.current.getTime() + ms);
  }
}
