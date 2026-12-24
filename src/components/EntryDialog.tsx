import { useState, type FormEvent } from 'react';
import type { Backend } from '../backend/types';
import { CHALLENGE } from '../config';
import { STATUS_LABEL, dateKey, phaseAt, validateEdit } from '../domain/challenge';
import type { Entry, Slot, Status } from '../domain/types';
import { useAction } from '../hooks/useAction';
import { useNow } from '../hooks/useNow';
import { Cover } from './Cover';
import { Modal } from './Modal';
import { longDate } from './format';

interface Props {
  backend: Backend;
  entry: Entry;
  me: Slot;
  nameOf: (slot: Slot) => string;
  onClose: () => void;
}

export function EntryDialog(props: Props) {
  const { entry, me, nameOf, onClose } = props;
  const closed = phaseAt(useNow()) === 'closed';
  const own = entry.player === me;

  return (
    <Modal title={entry.title} onClose={onClose}>
      <Cover id={entry.game} title={entry.title} />
      {entry.voided ? (
        <p>De {nameOf(entry.player)}. Anulado por {nameOf(entry.voided.by)}: {entry.voided.reason}</p>
      ) : (
        (!own || closed) && (
          <>
            <p>
              De {nameOf(entry.player)}. {STATUS_LABEL[entry.status]}
              {entry.status === 'done' && ` el ${longDate(entry.finishedOn)}`}.
            </p>
            {entry.note && <p className="note">{entry.note}</p>}
          </>
        )
      )}
      {closed ? (
        <p className="hint">El reto cerró y ya no se puede cambiar.</p>
      ) : own ? (
        entry.voided ? <p className="hint">Solo otro jugador puede restaurarlo.</p> : <OwnerForm {...props} />
      ) : (
        <JudgeForm {...props} />
      )}
    </Modal>
  );
}

function OwnerForm({ backend, entry, onClose }: Props) {
  const today = dateKey(Date.now());
  const [status, setStatus] = useState<Status>(entry.status);
  const [finishedOn, setFinishedOn] = useState(entry.finishedOn || today);
  const [note, setNote] = useState(entry.note);
  const [confirming, setConfirming] = useState(false);
  const { busy, error, setError, run } = useAction();

  async function submit(event: FormEvent) {
    event.preventDefault();
    const edit = { status, note: note.trim(), finishedOn: status === 'done' ? finishedOn : '' };
    const problem = validateEdit(edit, Date.now());
    if (problem) return setError(problem);
    if (await run(() => backend.editEntry(entry.id, edit))) onClose();
  }
  async function remove() {
    if (!confirming) return setConfirming(true);
    if (await run(() => backend.removeEntry(entry.id))) onClose();
  }

  return (
    <form onSubmit={submit} noValidate>
      <label>
        Estado
        <select value={status} onChange={(e) => setStatus(e.target.value as Status)}>
          {Object.entries(STATUS_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      {status === 'done' && (
        <label>
          Fecha en que lo completaste
          <input type="date" required value={finishedOn} min={`${CHALLENGE.year}-01-01`} max={`${CHALLENGE.year}-12-31`}
            onChange={(e) => setFinishedOn(e.target.value)} />
        </label>
      )}
      <label>
        Prueba o comentario
        <textarea rows={2} maxLength={500} placeholder="Enlace a la captura, horas, qué te pareció" value={note}
          onChange={(e) => setNote(e.target.value)} />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions">
        <button className="go" disabled={busy}>Guardar</button>
        <button type="button" className="bad" disabled={busy} onClick={remove}>
          {confirming ? 'Toca otra vez para quitarlo' : 'Quitar de mi repisa'}
        </button>
      </div>
    </form>
  );
}

function JudgeForm({ backend, entry, me, onClose }: Props) {
  const [reason, setReason] = useState('');
  const { busy, error, setError, run } = useAction();

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!entry.voided && !reason.trim()) return setError('Escribe el motivo.');
    const done = await run(() =>
      entry.voided ? backend.restoreEntry(entry.id) : backend.voidEntry(entry.id, me, reason.trim()),
    );
    if (done) onClose();
  }

  return (
    <form onSubmit={submit}>
      {!entry.voided && (
        <label>
          Motivo para anularlo
          <textarea rows={2} maxLength={300} required placeholder="Ej.: usó un guardado descargado" value={reason}
            onChange={(e) => setReason(e.target.value)} />
        </label>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions">
        <button className={entry.voided ? 'go' : 'bad'} disabled={busy}>
          {entry.voided ? 'Restaurar juego' : 'Anular por trampa'}
        </button>
      </div>
    </form>
  );
}
