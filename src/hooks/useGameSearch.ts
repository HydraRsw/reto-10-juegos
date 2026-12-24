import { useEffect, useState } from 'react';
import { RAWG_KEY } from '../config';
import { MIN_QUERY, searchRawg, type FoundGame } from '../search/rawg';

export interface GameSearch {
  state: 'idle' | 'loading' | 'ready' | 'failed';
  found: FoundGame[];
}

const IDLE: GameSearch = { state: 'idle', found: [] };

/** Busca en RAWG cuando se deja de escribir y descarta respuestas viejas. */
export function useGameSearch(query: string): GameSearch {
  const [search, setSearch] = useState<GameSearch>(IDLE);

  useEffect(() => {
    if (!RAWG_KEY || query.length < MIN_QUERY) return setSearch(IDLE);
    const controller = new AbortController();
    setSearch({ state: 'loading', found: [] });
    const timer = setTimeout(() => {
      searchRawg(query, controller.signal)
        .then((found) => !controller.signal.aborted && setSearch({ state: 'ready', found }))
        .catch((error) => {
          if (controller.signal.aborted) return;
          console.error(error);
          setSearch({ state: 'failed', found: [] });
        });
    }, 400);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  return search;
}
