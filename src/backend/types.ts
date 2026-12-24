import type { ChallengeData, EntryEdit, Game, Session, Slot } from '../domain/types';

/**
 * Todo lo que la interfaz necesita de un servidor. Hay dos versiones:
 * `firebase.ts` (la real) y `demo.ts` (este navegador). Para cambiar de
 * proveedor basta escribir otra que cumpla esto.
 */
export interface Backend {
  readonly demo: boolean;

  onSession(next: (session: Session | null) => void): () => void;
  login(username: string, password: string, remember: boolean): Promise<void>;
  register(username: string, password: string, remember: boolean): Promise<void>;
  claimSlot(): Promise<void>;
  logout(): Promise<void>;
  /** Cambia el nombre visible, que también sirve para entrar. */
  rename(name: string): Promise<void>;
  changePassword(current: string, next: string): Promise<void>;

  watch(next: (data: ChallengeData) => void, fail: (error: unknown) => void): () => void;
  addEntry(player: Slot, game: Game): Promise<void>;
  editEntry(id: string, edit: EntryEdit): Promise<void>;
  removeEntry(id: string): Promise<void>;
  voidEntry(id: string, by: Slot, reason: string): Promise<void>;
  restoreEntry(id: string): Promise<void>;
  addGame(game: Game, by: Slot): Promise<void>;
  removeGame(id: string): Promise<void>;
}

export const NAME_TAKEN = 'Ese nombre ya está en uso.';

/** Error cuyo mensaje se puede mostrar tal cual. */
export class UserError extends Error {}

export const FULL = 'Ya están ocupados todos los lugares del reto.';
