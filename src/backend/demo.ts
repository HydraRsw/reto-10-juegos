import { CHALLENGE } from '../config';
import { entryId, normalize, phaseAt } from '../domain/challenge';
import type { ChallengeData, Session } from '../domain/types';
import { FULL, NAME_TAKEN, UserError, type Backend } from './types';
import { loginKey } from './username';

/**
 * Versión de prueba: guarda en este navegador y no comprueba contraseñas.
 * Sirve para ver y desarrollar la página sin configurar Firebase.
 */
const DATA = 'reto-demo-data';
const USER = 'reto-demo-user';

function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '') as T;
  } catch {
    return fallback;
  }
}

export function createDemoBackend(): Backend {
  const load = () => read<ChallengeData>(DATA, { players: [], entries: [], games: [] });
  const watchers = new Set<(d: ChallengeData) => void>();
  const listeners = new Set<(s: Session | null) => void>();

  const session = (): Session | null => {
    const username = read<string | null>(USER, null);
    if (!username) return null;
    const player = load().players.find((p) => normalize(p.name) === normalize(username));
    return { username, slot: player?.slot ?? null };
  };
  const announce = () => listeners.forEach((l) => l(session()));
  const enter = (username: string | null) => {
    localStorage.setItem(USER, JSON.stringify(username));
    announce();
  };
  const change = async (edit: (d: ChallengeData) => void) => {
    if (phaseAt(Date.now()) === 'closed') throw new UserError('El reto ya cerró.');
    const data = load();
    edit(data);
    localStorage.setItem(DATA, JSON.stringify(data));
    watchers.forEach((w) => w(data));
  };
  const patch = (id: string, fields: object) =>
    change((d) => {
      d.entries = d.entries.map((e) => (e.id === id ? { ...e, ...fields } : e));
    });

  // Otra pestaña hizo un cambio.
  addEventListener('storage', () => {
    watchers.forEach((w) => w(load()));
    announce();
  });

  return {
    demo: true,
    onSession(next) {
      listeners.add(next);
      next(session());
      return () => listeners.delete(next);
    },
    async login(username) {
      const key = loginKey(username);
      const player = load().players.find((p) => normalize(p.name) === key);
      if (!player) throw new UserError('Ese usuario no existe. Créalo en «Crear usuario».');
      enter(player.name);
    },
    async register(username) {
      const key = loginKey(username);
      const { players } = load();
      if (players.some((p) => normalize(p.name) === key)) throw new UserError('Ese usuario ya existe.');
      const slot = CHALLENGE.slots.find((s) => !players.some((p) => p.slot === s));
      if (!slot) throw new UserError(FULL);
      await change((d) => void d.players.push({ slot, name: username.trim() }));
      enter(username.trim());
    },
    async claimSlot() {
      throw new UserError(FULL);
    },
    async logout() {
      enter(null);
    },
    async rename(name) {
      const key = loginKey(name);
      const slot = session()?.slot;
      await change((d) => {
        if (d.players.some((p) => p.slot !== slot && normalize(p.name) === key)) throw new UserError(NAME_TAKEN);
        d.players = d.players.map((p) => (p.slot === slot ? { ...p, name: name.trim() } : p));
      });
      enter(name.trim());
    },
    async changePassword() {
      throw new UserError('En la demostración no hay contraseñas.');
    },
    watch(next) {
      watchers.add(next);
      next(load());
      return () => watchers.delete(next);
    },
    addEntry: (player, game) =>
      change((d) => {
        const id = entryId(player, game.id);
        if (d.entries.some((e) => e.id === id)) return;
        d.entries.push({
          id, player, game: game.id, title: game.title,
          status: 'todo', finishedOn: '', note: '', voided: null, createdAt: Date.now(),
        });
      }),
    editEntry: (id, { status, finishedOn, note }) => patch(id, { status, finishedOn, note }),
    removeEntry: (id) => change((d) => void (d.entries = d.entries.filter((e) => e.id !== id))),
    voidEntry: (id, by, reason) => patch(id, { voided: { reason, by, at: Date.now() } }),
    restoreEntry: (id) => patch(id, { voided: null }),
    addGame: (game, by) => change((d) => void d.games.push({ id: game.id, title: game.title, by })),
    removeGame: (id) => change((d) => void (d.games = d.games.filter((g) => g.id !== id))),
  };
}
