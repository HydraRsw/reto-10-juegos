import { initializeApp, type FirebaseOptions } from 'firebase/app';
import {
  EmailAuthProvider,
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  onAuthStateChanged,
  reauthenticateWithCredential,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type QuerySnapshot,
  type Timestamp,
} from 'firebase/firestore';
import { CHALLENGE } from '../config';
import { entryId, normalize } from '../domain/challenge';
import type { ChallengeData, CustomGame, Entry, Player, Session, Slot } from '../domain/types';
import { FULL, NAME_TAKEN, UserError, type Backend } from './types';
import { loginKey } from './username';

/**
 * Firebase pide un correo, pero aquí nadie usa el suyo: se arma uno interno
 * con el nombre de usuario. Nunca se le envía nada.
 */
const toEmail = (username: string) => `${loginKey(username)}@reto10.local`;

const WRONG = new Set(['auth/invalid-credential', 'auth/user-not-found', 'auth/wrong-password']);

const millis = (t: Timestamp | null | undefined) => t?.toMillis() ?? Date.now();

export function createFirebaseBackend(options: FirebaseOptions): Backend {
  const app = initializeApp(options);
  const auth = getAuth(app);
  const db = getFirestore(app);

  const listeners = new Set<(s: Session | null) => void>();
  let session: Session | null | undefined;
  // Durante el registro la cuenta existe un instante sin lugar asignado:
  // se espera a terminar antes de avisar a la interfaz.
  let registering = false;
  let turn = 0;

  async function sessionOf(user: User): Promise<Session> {
    const username = user.displayName ?? user.email?.split('@')[0] ?? '';
    const member = await getDoc(doc(db, 'members', user.uid));
    const slot = member.exists() ? (member.data().slot as Slot) : null;
    if (!slot) return { username, slot: null };
    const seat = await getDoc(doc(db, 'slots', slot));
    return { username, slot: seat.data()?.uid === user.uid ? slot : null };
  }

  async function refresh() {
    const mine = ++turn;
    const user = auth.currentUser;
    const next = user ? await sessionOf(user) : null;
    if (mine !== turn) return;
    session = next;
    listeners.forEach((l) => l(next));
  }

  onAuthStateChanged(auth, () => {
    if (registering) return;
    refresh().catch((error) => {
      console.error(error);
      session = null;
      listeners.forEach((l) => l(null));
    });
  });

  /** Ocupa el primer lugar libre. La transacción evita que dos tomen el mismo. */
  async function claim(user: User, name: string) {
    await runTransaction(db, async (tx) => {
      const seats = await Promise.all(CHALLENGE.slots.map((s) => tx.get(doc(db, 'slots', s))));
      const free = seats.find((s) => !s.exists());
      if (!free) throw new UserError(FULL);
      tx.set(free.ref, { uid: user.uid, name });
      tx.set(doc(db, 'members', user.uid), { slot: free.id });
    });
  }

  /**
   * El correo interno de una cuenta no se puede cambiar. Al renombrar se guarda
   * en `logins` que el nombre nuevo entra a la cuenta original.
   */
  async function originalLogin(key: string): Promise<string | null> {
    try {
      return (await getDoc(doc(db, 'logins', key))).data()?.login ?? null;
    } catch {
      return null;
    }
  }

  const persist = (remember: boolean) =>
    setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);

  return {
    demo: false,

    onSession(next) {
      listeners.add(next);
      if (session !== undefined) next(session);
      return () => listeners.delete(next);
    },

    async login(username, password, remember) {
      const email = toEmail(username);
      await persist(remember);
      try {
        await signInWithEmailAndPassword(auth, email, password);
      } catch (error) {
        const login = WRONG.has((error as { code?: string }).code ?? '') && (await originalLogin(loginKey(username)));
        if (!login) throw error;
        await signInWithEmailAndPassword(auth, toEmail(login), password);
      }
      await refresh(); // así un fallo al leer el lugar llega al formulario
    },

    async register(username, password, remember) {
      const email = toEmail(username);
      const name = username.trim();
      if (await originalLogin(loginKey(username))) throw new UserError(NAME_TAKEN);
      registering = true;
      try {
        await persist(remember);
        const { user } = await createUserWithEmailAndPassword(auth, email, password);
        try {
          await updateProfile(user, { displayName: name });
          await claim(user, name);
        } catch (error) {
          await deleteUser(user).catch(() => signOut(auth));
          throw error;
        }
      } finally {
        registering = false;
        await refresh();
      }
    },

    async claimSlot() {
      const user = auth.currentUser;
      if (!user) throw new UserError('Inicia sesión otra vez.');
      await claim(user, user.displayName ?? user.email!.split('@')[0]);
      await refresh();
    },

    logout: () => signOut(auth),

    async rename(name) {
      const user = auth.currentUser;
      const slot = session?.slot;
      if (!user?.email || !slot) throw new UserError('Inicia sesión otra vez.');
      const next = loginKey(name);
      const original = user.email.split('@')[0];
      const seats = (await getDocs(collection(db, 'slots'))).docs;
      const current = normalize(seats.find((s) => s.id === slot)!.data().name);
      const taken = seats.some((s) => s.id !== slot && normalize(s.data().name) === next);
      if (taken || (next !== current && next !== original && (await originalLogin(next)))) throw new UserError(NAME_TAKEN);

      const batch = writeBatch(db);
      batch.update(doc(db, 'slots', slot), { name: name.trim() });
      if (next !== current) {
        if (next !== original) batch.set(doc(db, 'logins', next), { login: original });
        if (current !== original) batch.delete(doc(db, 'logins', current));
      }
      await batch.commit();
      await updateProfile(user, { displayName: name.trim() });
      await refresh();
    },

    async changePassword(current, next) {
      const user = auth.currentUser;
      if (!user?.email) throw new UserError('Inicia sesión otra vez.');
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, current));
      await updatePassword(user, next);
    },

    watch(next, fail) {
      const parts: Partial<ChallengeData> = {};
      const emit = () => {
        if (parts.players && parts.entries && parts.games) next({ ...(parts as ChallengeData) });
      };
      const on = <K extends keyof ChallengeData>(
        path: string,
        key: K,
        read: (s: QuerySnapshot) => ChallengeData[K],
      ) =>
        onSnapshot(
          collection(db, path),
          (s) => {
            parts[key] = read(s);
            emit();
          },
          fail,
        );

      const stops = [
        on('slots', 'players', (s) =>
          s.docs.map((d): Player => ({ slot: d.id as Slot, name: d.data().name })),
        ),
        on('entries', 'entries', (s) =>
          s.docs.map((d): Entry => {
            const x = d.data({ serverTimestamps: 'estimate' });
            return {
              id: d.id,
              player: x.player,
              game: x.game,
              title: x.title,
              status: x.status,
              finishedOn: x.finishedOn,
              note: x.note,
              voided: x.voided && { ...x.voided, at: millis(x.voided.at) },
              createdAt: millis(x.createdAt),
            };
          }),
        ),
        on('games', 'games', (s) =>
          s.docs.map((d): CustomGame => ({ id: d.id, title: d.data().title, by: d.data().by })),
        ),
      ];
      return () => stops.forEach((stop) => stop());
    },

    addEntry: (player, game) =>
      setDoc(doc(db, 'entries', entryId(player, game.id)), {
        player,
        game: game.id,
        title: game.title,
        status: 'todo',
        finishedOn: '',
        note: '',
        voided: null,
        createdAt: serverTimestamp(),
      }),
    editEntry: (id, { status, finishedOn, note }) =>
      updateDoc(doc(db, 'entries', id), { status, finishedOn, note }),
    removeEntry: (id) => deleteDoc(doc(db, 'entries', id)),
    voidEntry: (id, by, reason) =>
      updateDoc(doc(db, 'entries', id), { voided: { reason, by, at: serverTimestamp() } }),
    restoreEntry: (id) => updateDoc(doc(db, 'entries', id), { voided: null }),
    addGame: (game, by) => setDoc(doc(db, 'games', game.id), { title: game.title, by }),
    removeGame: (id) => deleteDoc(doc(db, 'games', id)),
  };
}
