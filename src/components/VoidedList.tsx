import type { Entry, Slot } from '../domain/types';
import { longDate } from './format';

interface Props {
  entries: Entry[];
  nameOf: (slot: Slot) => string;
  onOpen: (id: string) => void;
}

export function VoidedList({ entries, nameOf, onOpen }: Props) {
  const list = entries.filter((e) => e.voided).sort((a, b) => b.voided!.at - a.voided!.at);
  return (
    <section className="band voided">
      <h2>Juegos anulados</h2>
      {!list.length && (
        <p>Ninguno por ahora. Para anular uno, toca el juego en la repisa y escribe el motivo. Deja de contar hasta que otro jugador lo restaure.</p>
      )}
      <ul>
        {list.map((e) => (
          <li key={e.id}>
            <div>
              <s>{e.title}</s> de {nameOf(e.player)}
              <p>{e.voided!.reason}</p>
              <p>Lo anuló {nameOf(e.voided!.by)} el {longDate(e.voided!.at)}.</p>
            </div>
            <button className="bad" onClick={() => onOpen(e.id)}>Revisar</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
