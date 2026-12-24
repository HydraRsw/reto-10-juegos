import { useMemo, useState } from 'react';
import { CHALLENGE, RAWG_KEY } from '../config';
import { CATALOG } from '../data/catalog';
import { STATUS_LABEL, gameId, normalize, shelfOf } from '../domain/challenge';
import type { ChallengeData, Entry, Game, Slot, Status } from '../domain/types';
import { useGameSearch } from '../hooks/useGameSearch';
import type { FoundGame } from '../search/rawg';
import { Cover } from './Cover';

interface Props {
  data: ChallengeData;
  me: Slot;
  nameOf: (slot: Slot) => string;
  locked: boolean;
  busy: boolean;
  onOpen: (id: string) => void;
  onTake: (game: Game) => void;
  onAdd: (game: Game) => void;
  onRemove: (id: string) => void;
}

type Filter = 'all' | 'free' | Status;

function allGames({ games, entries }: ChallengeData): Game[] {
  const map = new Map<string, Game>(CATALOG.map((title) => [gameId(title), { id: gameId(title), title }]));
  for (const g of games) if (!map.has(g.id)) map.set(g.id, g);
  for (const e of entries) if (!map.has(e.game)) map.set(e.game, { id: e.game, title: e.title });
  return [...map.values()].sort((a, b) => a.title.localeCompare(b.title, 'es', { numeric: true }));
}

export function GameList({ data, me, nameOf, locked, busy, onOpen, onTake, onAdd, onRemove }: Props) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const games = useMemo(() => allGames(data), [data]);
  const byGame = useMemo(() => {
    const map = new Map<string, Entry[]>();
    for (const e of data.entries) map.set(e.game, [...(map.get(e.game) ?? []), e]);
    return map;
  }, [data]);

  const text = query.trim();
  const newId = text ? gameId(text) : '';
  const full = shelfOf(data.entries, me).length >= CHALLENGE.goal;

  // RAWG solo aporta juegos nuevos con «Todos» o «Sin elegir»: lo demás ya está en las repisas.
  const wide = filter === 'all' || filter === 'free';
  const { state, found } = useGameSearch(wide && !locked ? text : '');
  const details = new Map(found.map((g) => [g.id, g]));
  const canCreate =
    !locked && text && state !== 'loading' && !details.has(newId) && !games.some((g) => g.id === newId);

  const local = games.filter((g) => {
    const taken = byGame.get(g.id) ?? [];
    if (text && !normalize(g.title).includes(normalize(text))) return false;
    if (filter === 'all') return true;
    if (filter === 'free') return taken.length === 0;
    return taken.some((e) => !e.voided && e.status === filter);
  });

  const localIds = new Set(games.map((g) => g.id));
  const extra = found.filter((g) => !localIds.has(g.id));
  const total = local.length + extra.length;

  return (
    <main className="band">
      <h2>Lista de juegos</h2>
      <div className="filters">
        <label>
          Buscar o escribir uno nuevo
          <input id="search" type="search" maxLength={80} autoComplete="off" placeholder="Ej.: Hollow Knight"
            value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <label>
          Mostrar
          <select value={filter} onChange={(e) => setFilter(e.target.value as Filter)}>
            <option value="all">Todos</option>
            <option value="playing">Jugando ahora</option>
            <option value="todo">Por jugar</option>
            <option value="done">Completados</option>
            <option value="free">Sin elegir</option>
          </select>
        </label>
      </div>
      <p className="hint" role="status">
        {total ? `${total} ${total === 1 ? 'juego' : 'juegos'}.` : state === 'loading' ? '' : 'No hay juegos con ese filtro.'}
        {state === 'loading' && ' Buscando más…'}
        {state === 'failed' && ' No se pudo buscar en RAWG: solo ves la lista propia.'}
        {full && !locked && ' Tu repisa está llena: quita un juego para cambiarlo por otro.'}
      </p>
      {canCreate && (
        <button className="go create" disabled={busy} onClick={() => onAdd({ id: newId, title: text })}>
          Agregar «{text}» a la lista
        </button>
      )}
      <ul className="games">
        {[...local, ...extra].map((g) => {
          const info: FoundGame | undefined = details.get(g.id);
          const taken = byGame.get(g.id) ?? [];
          const mine = taken.find((e) => e.player === me);
          return (
            <li key={g.id}>
              <Cover id={g.id} title={g.title} />
              <div>
                <strong>{g.title}</strong>
                {info && (info.detail || info.metacritic !== null) && (
                  <small>
                    {info.detail}
                    {info.metacritic !== null && <b className="score">Metacritic {info.metacritic}</b>}
                  </small>
                )}
                {taken.map((e) => (
                  <small key={e.id}>{nameOf(e.player)}: {e.voided ? 'anulado' : STATUS_LABEL[e.status].toLowerCase()}</small>
                ))}
              </div>
              {g.by === me && !taken.length && !locked && (
                <button className="link" disabled={busy} aria-label={`Borrar ${g.title} de la lista`} onClick={() => onRemove(g.id)}>Borrar</button>
              )}
              {mine ? (
                <button onClick={() => onOpen(mine.id)}>Ver</button>
              ) : (
                !locked && <button disabled={busy || full} aria-label={`Elegir ${g.title}`} onClick={() => onTake(g)}>Elegir</button>
              )}
            </li>
          );
        })}
      </ul>
      {RAWG_KEY && (
        <p className="hint credit">
          Búsqueda, imágenes, años y notas: <a href="https://rawg.io/">RAWG</a>.
        </p>
      )}
    </main>
  );
}
