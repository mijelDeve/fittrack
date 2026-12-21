import type { Clock } from '../application/ports/Clock';
import { DateOnly } from '../domain/DateOnly';

export class SystemClock implements Clock {
  private readonly formatter: Intl.DateTimeFormat;

  constructor(timeZone: string) {
    this.formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  }

  now(): Date {
    return new Date();
  }

  today(): DateOnly {
    return DateOnly.unsafe(this.formatter.format(new Date()));
  }
}
