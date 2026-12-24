import { CHALLENGE } from '../config';
import type { Entry, EntryEdit, Slot, Status } from './types';

export const STATUS_LABEL: Record<Status, string> = {
  todo: 'Por jugar',
  playing: 'Jugando',
  done: 'Completado',
};

export type Phase = 'before' | 'active' | 'closed';

export function phaseAt(now: number): Phase {
  if (now < CHALLENGE.startsAt) return 'before';
  return now < CHALLENGE.closesAt ? 'active' : 'closed';
}

const DAY = 86_400_000;

export function daysUntil(target: number, now: number): number {
  return Math.max(0, Math.ceil((target - now) / DAY));
}

/** Cuántos juegos completos harían falta hoy para ir al día. */
export function expectedByNow(now: number): number {
  const { startsAt, closesAt, goal } = CHALLENGE;
  const progress = (now - startsAt) / (closesAt - startsAt);
  return Math.floor(goal * Math.min(1, Math.max(0, progress)));
}

/** Fecha AAAA-MM-DD en la zona horaria del reto. */
export function dateKey(now: number): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: CHALLENGE.timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function normalize(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

export function hash(text: string): number {
  let h = 7;
  for (const c of text) h = (h * 31 + c.codePointAt(0)!) >>> 0;
  return h;
}

/** Id estable de un juego: "Pokémon Esmeralda" y "pokemon  esmeralda" son el mismo. */
export function gameId(title: string): string {
  const plain = normalize(title);
  const slug = plain
    .replace(/&/g, 'y')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
  const lossy = !slug || /[^\x00-\x7f]/.test(plain);
  return lossy ? `${slug}-${hash(plain).toString(36)}`.replace(/^-/, '') : slug;
}

export const entryId = (player: Slot, game: string) => `${player}-${game}`;

const ORDER: Record<Status, number> = { done: 0, playing: 1, todo: 2 };

/** Juegos que cuentan para un jugador (sin los anulados), en orden de repisa. */
export function shelfOf(entries: Entry[], player: Slot): Entry[] {
  return entries
    .filter((e) => e.player === player && !e.voided)
    .sort(
      (a, b) =>
        ORDER[a.status] - ORDER[b.status] ||
        a.finishedOn.localeCompare(b.finishedOn) ||
        a.createdAt - b.createdAt,
    );
}

export const countDone = (shelf: Entry[]) => shelf.filter((e) => e.status === 'done').length;

/** Devuelve el problema en palabras, o null si el cambio es válido. */
export function validateEdit(edit: EntryEdit, now: number): string | null {
  if (phaseAt(now) === 'closed') return 'El reto ya cerró: la lista no se puede cambiar.';
  if (edit.status !== 'done') return null;
  if (phaseAt(now) === 'before') return `El reto empieza el 1 de enero de ${CHALLENGE.year}. Antes no se puede completar un juego.`;
  if (!edit.finishedOn.startsWith(`${CHALLENGE.year}-`)) return `La fecha debe ser de ${CHALLENGE.year}.`;
  if (edit.finishedOn > dateKey(now)) return 'La fecha no puede ser futura.';
  return null;
}
