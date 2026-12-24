export type Slot = 'p1' | 'p2' | 'p3';
export type Status = 'todo' | 'playing' | 'done';

export interface Player {
  slot: Slot;
  name: string;
}

export interface Voided {
  reason: string;
  by: Slot;
  /** Milisegundos desde 1970. */
  at: number;
}

/** Un juego en la repisa de un jugador. Su id es `${player}-${game}`: no se puede repetir. */
export interface Entry {
  id: string;
  player: Slot;
  game: string;
  title: string;
  status: Status;
  /** AAAA-MM-DD, o vacío si no está terminado. */
  finishedOn: string;
  note: string;
  voided: Voided | null;
  createdAt: number;
}

export type EntryEdit = Pick<Entry, 'status' | 'finishedOn' | 'note'>;

/** Juego agregado a mano a la lista. */
export interface CustomGame {
  id: string;
  title: string;
  by: Slot;
}

export interface Game {
  id: string;
  title: string;
  /** Quién lo agregó, si no viene del catálogo. */
  by?: Slot;
}

export interface ChallengeData {
  players: Player[];
  entries: Entry[];
  games: CustomGame[];
}

export interface Session {
  username: string;
  /** null: la cuenta existe pero no ocupa ninguno de los tres lugares. */
  slot: Slot | null;
}
