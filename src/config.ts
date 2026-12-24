import type { FirebaseOptions } from 'firebase/app';
import type { Slot } from './domain/types';

/**
 * Reglas del reto. Si cambias fechas o cupos, cambia también `firestore.rules`:
 * el servidor aplica sus propias reglas aunque alguien modifique la página.
 */
export const CHALLENGE = {
  title: 'Reto 10 juegos 2027',
  year: 2027,
  goal: 10,
  /** 13 lugares: p1 a p13. */
  slots: Array.from({ length: 13 }, (_, i): Slot => `p${i + 1}`),
  timeZone: 'America/Bogota',
  startsAt: Date.parse('2027-01-01T00:00:00-05:00'),
  closesAt: Date.parse('2028-01-01T00:00:00-05:00'),
} as const;

/**
 * Pega aquí lo que muestra Firebase en Configuración del proyecto > Tus apps.
 * No es secreto: la seguridad está en `firestore.rules`.
 * Mientras `apiKey` esté vacío, la página funciona en modo demostración.
 */
export const FIREBASE: FirebaseOptions = {
  apiKey: 'AIzaSyBkbjybixUNa2BCPh-WSP7Rs9rj9RIDy60',
  authDomain: "reto10juegos.firebaseapp.com",
  projectId: "reto10juegos",
  appId: '1:553389274446:web:2eacef854ea45d2e5cda1f',
};

/**
 * Clave gratuita de https://rawg.io/apidocs para buscar juegos. Es visible en
 * la página: solo sirve para consultar RAWG. Vacía, se usa solo la lista propia.
 */
export const RAWG_KEY = '6ea2465f910b4be0b83106d6f9f877d7';
