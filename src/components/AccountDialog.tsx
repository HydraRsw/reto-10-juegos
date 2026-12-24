import { useState, type FormEvent } from 'react';
import type { Backend } from '../backend/types';
import { useAction } from '../hooks/useAction';
import { Modal } from './Modal';

export function AccountDialog({ backend, name, onClose }: { backend: Backend; name: string; onClose: () => void }) {
  const [saved, setSaved] = useState(false);
  const { busy, error, setError, run } = useAction();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (form.get('next') !== form.get('repeat')) return setError('Las contraseñas no coinciden.');
    setSaved(await run(() => backend.changePassword(String(form.get('current')), String(form.get('next')))));
  }

  return (
    <Modal title={name} onClose={onClose}>
      {saved ? (
        <p role="status">Contraseña cambiada.</p>
      ) : (
        <form onSubmit={submit}>
          <input type="text" name="username" autoComplete="username" value={name} readOnly hidden />
          <label>Contraseña actual<input name="current" type="password" required autoComplete="current-password" /></label>
          <label>Contraseña nueva<input name="next" type="password" required minLength={8} autoComplete="new-password" /></label>
          <label>Repite la nueva<input name="repeat" type="password" required autoComplete="new-password" /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="go" disabled={busy}>Cambiar contraseña</button>
        </form>
      )}
    </Modal>
  );
}
