import { FIREBASE } from '../config';
import type { Backend } from './types';

/** Se carga solo la versión que se usa, para no descargar Firebase en la demo. */
export async function loadBackend(): Promise<Backend> {
  return FIREBASE.apiKey
    ? (await import('./firebase')).createFirebaseBackend(FIREBASE)
    : (await import('./demo')).createDemoBackend();
}
