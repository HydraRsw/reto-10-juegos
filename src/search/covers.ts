import { RAWG_KEY } from '../config';
import { COVER_NAMES } from '../data/coverNames';
import { gameId, normalize } from '../domain/challenge';
import { fetchGames, type RawgGame } from './rawg';

const STORE = 'reto-covers-1';
const PARALLEL = 3;

/** Direcciones ya conocidas. null: se buscó y no hay imagen. */
const covers = new Map<string, string | null>(load());

function load(): [string, string][] {
  try {
    return Object.entries(JSON.parse(localStorage.getItem(STORE) ?? '{}') as Record<string, string>);
  } catch {
    return [];
  }
}

function save() {
  try {
    localStorage.setItem(STORE, JSON.stringify(Object.fromEntries([...covers].filter(([, url]) => url))));
  } catch {
    // Sin almacenamiento solo se vuelven a pedir en la próxima visita.
  }
}

/** RAWG sirve una versión de 600×400, mucho más liviana que la original. */
export function smallImage(url: string | null | undefined): string | null {
  if (!url?.startsWith('https://media.rawg.io/media/')) return null;
  return url.replace(/\/media\/(games|screenshots)\//, '/media/crop/600/400/$1/');
}

/** El mismo título si está; si no, el resultado más relevante que comparta una palabra importante. */
export function pickCover(results: RawgGame[], title: string): string | null {
  const id = gameId(title);
  const words = normalize(title).split(/[^a-z0-9]+/).filter((w) => w.length > 3);
  const match =
    results.find((g) => gameId(g.name) === id && g.background_image) ??
    results.find((g) => g.background_image && words.some((w) => normalize(g.name).includes(w)));
  return smallImage(match?.background_image);
}

/** Aprovecha las imágenes que ya vinieron en una búsqueda. */
export function rememberCovers(results: RawgGame[]) {
  for (const g of results) {
    const id = gameId(g.name.trim().slice(0, 80));
    const url = smallImage(g.background_image);
    if (url && !covers.get(id)) covers.set(id, url);
  }
  save();
}

export const knownCover = (id: string) => covers.get(id);

const pending = new Map<string, Promise<string | null>>();
const waiting: (() => void)[] = [];
let running = 0;

export function findCover(id: string, title: string): Promise<string | null> {
  const known = covers.get(id);
  if (known !== undefined || !RAWG_KEY) return Promise.resolve(known ?? null);
  let job = pending.get(id);
  if (!job) {
    job = request(id, title).finally(() => pending.delete(id));
    pending.set(id, job);
  }
  return job;
}

async function request(id: string, title: string): Promise<string | null> {
  if (running >= PARALLEL) await new Promise<void>((next) => waiting.push(next));
  running++;
  try {
    const name = COVER_NAMES[title] ?? title;
    const url = pickCover(await fetchGames(name, 10), name);
    covers.set(id, url);
    save();
    return url;
  } catch (error) {
    console.warn('Sin imagen para', title, error);
    return null; // No se recuerda: se intenta otra vez en la próxima visita.
  } finally {
    running--;
    waiting.shift()?.();
  }
}
