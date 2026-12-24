import type { CSSProperties } from 'react';
import { CHALLENGE } from '../config';
import { STATUS_LABEL, countDone, hash } from '../domain/challenge';
import type { Entry, Player } from '../domain/types';
import { Confetti } from './Confetti';
import { Cover } from './Cover';

interface Props {
  player: Player;
  shelf: Entry[];
  canAdd: boolean;
  onOpen: (id: string) => void;
}

export function focusSearch() {
  const input = document.getElementById('search');
  input?.scrollIntoView({ block: 'center' });
  input?.focus({ preventScroll: true });
}

export function Shelf({ player, shelf, canAdd, onOpen }: Props) {
  const done = countDone(shelf);
  const playing = shelf.filter((e) => e.status === 'playing').map((e) => e.title);
  const gaps = Math.max(0, CHALLENGE.goal - shelf.length);

  return (
    <section className="shelf">
      <div className="shelf-head">
        <h2>{player.name}</h2>
        <b key={done}>{done} de {CHALLENGE.goal}</b>
        <span>
          {done >= CHALLENGE.goal ? '¡Reto completo!' : playing.length ? `Jugando ${new Intl.ListFormat('es').format(playing)}` : 'Sin juego en curso'}
        </span>
      </div>
      <div className="row">
        {shelf.map((e, i) => {
          const h = hash(e.game);
          return (
            <button key={e.id} className={`spine ${e.status} c${h % 8}`} style={{ '--h': `${80 + (h % 5) * 5}%`, '--i': i } as CSSProperties}
              title={e.title} aria-label={`${e.title}, ${STATUS_LABEL[e.status]}`} onClick={() => onOpen(e.id)}>
              <Cover id={e.game} title={e.title} />
              <span>{e.title}</span>
            </button>
          );
        })}
        {Array.from({ length: gaps }, (_, i) =>
          i === 0 && canAdd ? (
            <button key={i} className="spine gap" style={{ '--i': shelf.length } as CSSProperties} aria-label="Elegir un juego" onClick={focusSearch}>+</button>
          ) : (
            <div key={i} className="spine gap" style={{ '--i': shelf.length + i } as CSSProperties} />
          ),
        )}
      </div>
      <div className="plank" style={{ '--p': Math.min(1, done / CHALLENGE.goal) } as CSSProperties} />
      <Confetti count={done} />
    </section>
  );
}
