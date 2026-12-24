import { useState, type FormEvent } from 'react';
import type { Backend } from '../backend/types';
import { useAction } from '../hooks/useAction';
import { Modal } from './Modal';

interface Props {
  backend: Backend;
  name: string;
  onClose: () => void;
}

export function AccountDialog(props: Props) {
  return (
    <Modal title="Mi usuario" onClose={props.onClose}>
      <NameForm {...props} />
      <PasswordForm {...props} />
    </Modal>
  );
}

function NameForm({ backend, name }: Props) {
  const [value, setValue] = useState(name);
  const [saved, setSaved] = useState(false);
  const { busy, error, run } = useAction();

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaved(await run(() => backend.rename(value)));
  }

  return (
    <form onSubmit={submit}>
      <label>
        Nombre de usuario
        <input value={value} required minLength={3} maxLength={20} autoComplete="off" autoCapitalize="none"
          onChange={(e) => { setValue(e.target.value); setSaved(false); }} />
      </label>
      <p className="hint">Con este nombre te ven los demás y entras a la página.</p>
      {error && <p className="error" role="alert">{error}</p>}
      {saved && <p role="status">Nombre cambiado.</p>}
      <button className="go" disabled={busy || value.trim() === name}>Guardar nombre</button>
    </form>
  );
}

function PasswordForm({ backend, name }: Props) {
  const [saved, setSaved] = useState(false);
  const { busy, error, setError, run } = useAction();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (form.get('next') !== form.get('repeat')) return setError('Las contraseñas no coinciden.');
    setSaved(await run(() => backend.changePassword(String(form.get('current')), String(form.get('next')))));
  }

  if (saved) return <p role="status">Contraseña cambiada.</p>;
  return (
    <details>
      <summary>Cambiar contraseña</summary>
      <form onSubmit={submit}>
        <input type="text" name="username" autoComplete="username" value={name} readOnly hidden />
        <label>Contraseña actual<input name="current" type="password" required autoComplete="current-password" /></label>
        <label>Contraseña nueva<input name="next" type="password" required minLength={8} autoComplete="new-password" /></label>
        <label>Repite la nueva<input name="repeat" type="password" required autoComplete="new-password" /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="go" disabled={busy}>Cambiar contraseña</button>
      </form>
    </details>
  );
}
