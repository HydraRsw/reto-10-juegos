import { useState, type FormEvent } from 'react';
import type { Backend } from '../backend/types';
import { CHALLENGE } from '../config';
import { useAction } from '../hooks/useAction';
import { Floaters } from './Floaters';

export function AuthScreen({ backend }: { backend: Backend }) {
  const [creating, setCreating] = useState(false);
  const { busy, error, setError, run } = useAction();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const username = String(form.get('username'));
    const password = String(form.get('password'));
    const remember = form.has('remember');
    if (creating && password !== form.get('repeat')) return setError('Las contraseñas no coinciden.');
    void run(() =>
      creating ? backend.register(username, password, remember) : backend.login(username, password, remember),
    );
  }

  return (
    <main className="auth wall">
      <Floaters />
      <h1>{CHALLENGE.title}</h1>
      <div className="deco" aria-hidden="true">
        {['done', 'done', 'done', 'playing', 'todo', 'todo'].map((s, i) => (
          <i key={i} className={`spine ${s} c${i}`} style={{ height: `${76 + ((i * 11) % 24)}%` }} />
        ))}
      </div>
      <div className="plank" />
      <form className="card" onSubmit={submit}>
        <h2>{creating ? 'Crear usuario' : 'Entrar'}</h2>
        <label>
          Usuario
          <input name="username" required minLength={3} maxLength={20} autoComplete="username" autoCapitalize="none" />
        </label>
        <label>
          Contraseña
          <input name="password" type="password" required minLength={creating ? 8 : 1}
            autoComplete={creating ? 'new-password' : 'current-password'} />
        </label>
        {creating && (
          <label>
            Repite la contraseña
            <input name="repeat" type="password" required autoComplete="new-password" />
          </label>
        )}
        <label className="check">
          <input name="remember" type="checkbox" defaultChecked /> Mantener la sesión en este dispositivo
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="go" disabled={busy}>{busy ? 'Un momento…' : creating ? 'Crear y entrar' : 'Entrar'}</button>
        <button type="button" className="link" onClick={() => { setCreating(!creating); setError(''); }}>
          {creating ? 'Ya tengo usuario' : 'Crear usuario'}
        </button>
        {creating && <p className="hint">Hay {CHALLENGE.slots.length} lugares en total. Guarda bien la contraseña: no se recupera por correo.</p>}
      </form>
    </main>
  );
}
