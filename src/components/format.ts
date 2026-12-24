import { CHALLENGE } from '../config';

/** Acepta milisegundos o AAAA-MM-DD. */
export function longDate(value: number | string): string {
  const time = typeof value === 'number' ? value : Date.parse(`${value}T12:00:00-05:00`);
  return new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', timeZone: CHALLENGE.timeZone }).format(time);
}
