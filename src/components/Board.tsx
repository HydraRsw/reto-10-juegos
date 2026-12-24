import { useEffect, useMemo, useState } from 'react';
import { explain } from '../backend/errors';
import type { Backend } from '../backend/types';
import { CHALLENGE } from '../config';
import { countDone, daysUntil, expectedByNow, phaseAt, shelfOf } from '../domain/challenge';
import type { ChallengeData, Slot } from '../domain/types';
import { useAction } from '../hooks/useAction';
import { useNow } from '../hooks/useNow';
import { AccountDialog } from './AccountDialog';
import { EntryDialog } from './EntryDialog';
import { Floaters } from './Floaters';
import { GameList } from './GameList';
import { Shelf, focusSearch } from './Shelf';
import { VoidedList } from './VoidedList';

function headline(now: number): string {
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  switch (phaseAt(now)) {
    case 'before':
      return `Empieza en ${plural(daysUntil(CHALLENGE.startsAt, now), 'día', 'días')}. Ya pueden ir armando la repisa.`;
    case 'closed':
      return `El reto cerró el 1 de enero de ${CHALLENGE.year + 1}. La lista ya no se puede cambiar.`;
    case 'active': {
      const need = expectedByNow(now);
      const left = daysUntil(CHALLENGE.closesAt, now);
      return `${left === 1 ? 'Queda' : 'Quedan'} ${plural(left, 'día', 'días')} para el cierre. ${
        need ? `Para ir al día ya tocan ${plural(need, 'completado', 'completados')}.` : ''
      }`;
    }
  }
}

export function Board({ backend, me }: { backend: Backend; me: Slot }) {
  const now = useNow();
  const closed = phaseAt(now) === 'closed';
  const [data, setData] = useState<ChallengeData>();
  const [problem, setProblem] = useState('');
  const [openId, setOpenId] = useState<string>();
  const [account, setAccount] = useState(false);
  const { busy, error, run } = useAction();

  useEffect(() => backend.watch(setData, (e) => setProblem(explain(e))), [backend]);

  const names = useMemo(
    () => Object.fromEntries((data?.players ?? []).map((p) => [p.slot, p.name])) as Partial<Record<Slot, string>>,
    [data],
  );
  const nameOf = (slot: Slot) => names[slot] ?? 'Alguien';

  if (problem) return <p className="splash" role="alert">{problem} Vuelve a abrir la página.</p>;
  if (!data) return <p className="splash">Cargando el reto…</p>;

  const shelves = data.players.map((player) => ({ player, shelf: shelfOf(data.entries, player.slot) }));
  const best = Math.max(0, ...shelves.map((s) => countDone(s.shelf)));
  const winners = shelves.filter((s) => best > 0 && countDone(s.shelf) === best).map((s) => s.player.name);
  const mine = shelves.find((s) => s.player.slot === me);
  const others = shelves
    .filter((s) => s !== mine)
    .sort((a, b) => countDone(b.shelf) - countDone(a.shelf) || a.player.name.localeCompare(b.player.name, 'es'));
  const free = CHALLENGE.slots.length - data.players.length;
  const entry = data.entries.find((e) => e.id === openId);

  return (
    <>
      <header className="wall band">
        <Floaters />
        <div className="head">
          <div>
            <h1>{CHALLENGE.title}</h1>
            <p>{headline(now)}</p>
          </div>
          <div className="user">
            <button onClick={focusSearch}>Buscar juegos</button>
            <button onClick={() => setAccount(true)}>{nameOf(me)} · Editar</button>
            <button onClick={() => run(() => backend.logout())}>Salir</button>
          </div>
        </div>
        {error && <p className="notice" role="alert">{error}</p>}
        {closed && winners.length > 0 && (
          <p className="notice">
            {winners.length === 1 ? 'Ganó' : 'Empataron'} {new Intl.ListFormat('es').format(winners)} con {best}{' '}
            {best === 1 ? 'juego completado' : 'juegos completados'}.
          </p>
        )}
        {mine && <Shelf player={mine.player} shelf={mine.shelf} canAdd={!closed} onOpen={setOpenId} />}
        <div className="others">
          {others.map(({ player, shelf }) => (
            <Shelf key={player.slot} player={player} shelf={shelf} canAdd={false} onOpen={setOpenId} />
          ))}
        </div>
        {free > 0 && !closed && <p className="missing">{free === 1 ? 'Queda 1 cupo libre.' : `Quedan ${free} cupos libres.`}</p>}
      </header>

      <GameList data={data} me={me} nameOf={nameOf} locked={closed} busy={busy} onOpen={setOpenId}
        onTake={(game) => run(() => backend.addEntry(me, game))}
        onAdd={(game) => run(() => backend.addGame(game, me))}
        onRemove={(id) => run(() => backend.removeGame(id))} />
      <VoidedList entries={data.entries} nameOf={nameOf} onOpen={setOpenId} />

      {entry && <EntryDialog key={entry.id} backend={backend} entry={entry} me={me} nameOf={nameOf} onClose={() => setOpenId(undefined)} />}
      {account && <AccountDialog backend={backend} name={nameOf(me)} onClose={() => setAccount(false)} />}
    </>
  );
}
