export const LOCALE = 'es-PE';

const numberFormats = new Map<number, Intl.NumberFormat>();
export function formatNumber(value: number, maxDecimals = 1): string {
  let f = numberFormats.get(maxDecimals);
  if (!f) {
    f = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: maxDecimals });
    numberFormats.set(maxDecimals, f);
  }
  return f.format(value);
}

/** Convierte texto de un input a número aceptando coma decimal. Vacío → undefined; inválido → NaN. */
export function parseDecimal(raw: string): number | undefined {
  const s = raw.trim().replace(',', '.');
  if (s === '') return undefined;
  return /^-?\d*\.?\d+$|^-?\d+\.$/.test(s) ? Number(s) : Number.NaN;
}

const toUtcDate = (iso: string) => new Date(`${iso}T00:00:00Z`);
const stripDot = (s: string) => s.replace(/\./g, '');

const shortDate = new Intl.DateTimeFormat(LOCALE, {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});
const shortDateYear = new Intl.DateTimeFormat(LOCALE, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
const longDate = new Intl.DateTimeFormat(LOCALE, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});
const weekdayShort = new Intl.DateTimeFormat(LOCALE, { weekday: 'narrow', timeZone: 'UTC' });

/** «12 dic» (añade el año si no es el actual). */
export function formatShortDate(iso: string, currentYear?: number): string {
  const d = toUtcDate(iso);
  const sameYear = currentYear === undefined || d.getUTCFullYear() === currentYear;
  return stripDot((sameYear ? shortDate : shortDateYear).format(d));
}

export function formatLongDate(iso: string): string {
  const s = longDate.format(toUtcDate(iso));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function formatWeekdayInitial(iso: string): string {
  return weekdayShort.format(toUtcDate(iso)).toUpperCase();
}

export function addDaysIso(iso: string, days: number): string {
  return new Date(toUtcDate(iso).getTime() + days * 86_400_000).toISOString().slice(0, 10);
}

/** «Hoy», «Ayer» o la fecha larga. */
export function relativeDayLabel(iso: string, todayIso: string): string {
  if (iso === todayIso) return 'Hoy';
  if (iso === addDaysIso(todayIso, -1)) return 'Ayer';
  if (iso === addDaysIso(todayIso, 1)) return 'Mañana';
  return formatLongDate(iso);
}

export function yearOf(iso: string): number {
  return Number(iso.slice(0, 4));
}
