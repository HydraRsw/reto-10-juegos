import type { Backend } from '../backend/types';
import { useAction } from '../hooks/useAction';

export function NoSlot({ backend, username }: { backend: Backend; username: string }) {
  const { busy, error, run } = useAction();
  return (
    <main className="auth wall">
      <div className="card">
        <h2>Hola, {username}</h2>
        <p>Tu usuario no ocupa ninguno de los tres lugares del reto.</p>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="go" disabled={busy} onClick={() => run(() => backend.claimSlot())}>Pedir un lugar</button>
        <button className="link" onClick={() => run(() => backend.logout())}>Salir</button>
      </div>
    </main>
  );
}
