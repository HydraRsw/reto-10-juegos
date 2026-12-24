import { RAWG_KEY } from '../config';
import { gameId, normalize } from '../domain/challenge';
import type { Game } from '../domain/types';
import { rememberCovers } from './covers';

/** Lo que se usa de cada resultado de RAWG. */
export interface RawgGame {
  name: string;
  released: string | null;
  metacritic: number | null;
  /** Cuántas personas lo tienen en su biblioteca: sirve como popularidad. */
  added: number;
  background_image?: string | null;
  parent_platforms?: { platform: { name: string } }[] | null;
}

export interface FoundGame extends Game {
  /** "2017 · Nintendo", o vacío. */
  detail: string;
  metacritic: number | null;
}

export const MIN_QUERY = 3;
const SHOWN = 24;
/** El servidor no acepta títulos más largos. */
const MAX_TITLE = 80;

/** Primero los que contienen todo lo buscado; dentro de cada grupo, los más populares. */
export function rank(results: RawgGame[], query: string): FoundGame[] {
  const words = normalize(query).split(/\s+/);
  const matches = (g: RawgGame) => {
    const name = normalize(g.name);
    return words.every((w) => name.includes(w)) ? 1 : 0;
  };
  const byId = new Map<string, FoundGame>();
  for (const g of [...results].sort((a, b) => matches(b) - matches(a) || b.added - a.added)) {
    const title = g.name.trim().slice(0, MAX_TITLE);
    const id = gameId(title);
    if (!title || byId.has(id)) continue;
    const platforms = (g.parent_platforms ?? []).map((p) => p.platform.name).slice(0, 4).join(', ');
    byId.set(id, {
      id,
      title,
      detail: [g.released?.slice(0, 4), platforms].filter(Boolean).join(' · '),
      metacritic: g.metacritic,
    });
  }
  return [...byId.values()].slice(0, SHOWN);
}

/** Resultados en el orden de relevancia de RAWG. */
export async function fetchGames(query: string, count: number, signal?: AbortSignal): Promise<RawgGame[]> {
  const params = new URLSearchParams({ key: RAWG_KEY, search: query, page_size: String(count) });
  const response = await fetch(`https://api.rawg.io/api/games?${params}`, { signal });
  if (!response.ok) throw new Error(`RAWG respondió ${response.status}`);
  return ((await response.json()) as { results: RawgGame[] }).results;
}

const cache = new Map<string, FoundGame[]>();

export async function searchRawg(query: string, signal: AbortSignal): Promise<FoundGame[]> {
  const key = normalize(query);
  const known = cache.get(key);
  if (known) return known;
  const results = await fetchGames(query, 40, signal);
  rememberCovers(results);
  const found = rank(results, query);
  cache.set(key, found);
  return found;
}
