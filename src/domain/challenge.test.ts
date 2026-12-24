import { describe, expect, it } from 'vitest';
import { CHALLENGE } from '../config';
import { CATALOG } from '../data/catalog';
import { dateKey, daysUntil, expectedByNow, gameId, phaseAt, shelfOf, validateEdit } from './challenge';
import type { Entry } from './types';

const at = (iso: string) => Date.parse(iso);

describe('calendario', () => {
  it('abre y cierra a medianoche de Bogotá', () => {
    expect(phaseAt(at('2026-12-31T23:59:59-05:00'))).toBe('before');
    expect(phaseAt(at('2027-01-01T00:00:00-05:00'))).toBe('active');
    expect(phaseAt(at('2027-12-31T23:59:59-05:00'))).toBe('active');
    expect(phaseAt(at('2028-01-01T00:00:00-05:00'))).toBe('closed');
  });
  it('calcula ritmo y días', () => {
    expect(expectedByNow(CHALLENGE.startsAt)).toBe(0);
    expect(expectedByNow(at('2027-07-03T00:00:00-05:00'))).toBe(5);
    expect(expectedByNow(CHALLENGE.closesAt + 1)).toBe(10);
    expect(daysUntil(CHALLENGE.startsAt, at('2026-12-23T20:00:00-05:00'))).toBe(9);
  });
  it('usa la fecha local del reto, no UTC', () => {
    expect(dateKey(at('2027-12-31T23:00:00-05:00'))).toBe('2027-12-31');
  });
});

describe('juegos', () => {
  it('reconoce el mismo título escrito distinto', () => {
    expect(gameId('Pokémon Esmeralda')).toBe(gameId('  pokemon   esmeralda '));
    expect(gameId('ゼルダ')).not.toBe(gameId('マリオ'));
  });
  it('el catálogo no tiene repetidos', () => {
    expect(new Set(CATALOG.map(gameId)).size).toBe(CATALOG.length);
  });
  it('los anulados no cuentan y los completados van primero', () => {
    const e = (id: string, over: Partial<Entry>): Entry => ({
      id, player: 'p1', game: id, title: id, status: 'todo', finishedOn: '', note: '', voided: null, createdAt: 0, ...over,
    });
    const list = [
      e('a', {}),
      e('b', { status: 'done', finishedOn: '2027-02-01' }),
      e('c', { status: 'done', voided: { reason: 'x', by: 'p2', at: 0 } }),
      e('d', { player: 'p2' }),
    ];
    expect(shelfOf(list, 'p1').map((x) => x.id)).toEqual(['b', 'a']);
  });
});

describe('validateEdit', () => {
  const now = at('2027-05-10T12:00:00-05:00');
  const done = (finishedOn: string) => ({ status: 'done' as const, finishedOn, note: '' });
  it('acepta fechas del año hasta hoy', () => expect(validateEdit(done('2027-05-10'), now)).toBeNull());
  it('rechaza futuro y otros años', () => {
    expect(validateEdit(done('2027-05-11'), now)).toMatch(/futura/);
    expect(validateEdit(done('2026-05-11'), now)).toMatch(/2027/);
  });
  it('no deja completar antes ni cambiar después', () => {
    expect(validateEdit(done('2027-01-01'), CHALLENGE.startsAt - 1)).toMatch(/empieza/);
    expect(validateEdit({ status: 'todo', finishedOn: '', note: '' }, CHALLENGE.closesAt)).toMatch(/cerró/);
  });
});
