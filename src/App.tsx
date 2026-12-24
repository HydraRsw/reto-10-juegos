import { useEffect, useState } from 'react';
import type { Backend } from './backend/types';
import { AuthScreen } from './components/AuthScreen';
import { Board } from './components/Board';
import { NoSlot } from './components/NoSlot';
import type { Session } from './domain/types';

export function App({ backend }: { backend: Backend }) {
  // undefined: todavía no se sabe si hay una sesión guardada.
  const [session, setSession] = useState<Session | null>();
  useEffect(() => backend.onSession(setSession), [backend]);

  return (
    <>
      {backend.demo && (
        <p className="demo">
          Modo demostración: se guarda solo en este navegador y cualquier contraseña sirve. Falta configurar Firebase.
        </p>
      )}
      {session === undefined ? (
        <p className="splash">Cargando…</p>
      ) : !session ? (
        <AuthScreen backend={backend} />
      ) : !session.slot ? (
        <NoSlot backend={backend} username={session.username} />
      ) : (
        <Board backend={backend} me={session.slot} />
      )}
    </>
  );
}
