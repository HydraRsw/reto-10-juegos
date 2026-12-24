import { UserError } from './types';

const MESSAGES: Record<string, string> = {
  'auth/invalid-credential': 'Usuario o contraseña incorrectos.',
  'auth/wrong-password': 'Usuario o contraseña incorrectos.',
  'auth/user-not-found': 'Usuario o contraseña incorrectos.',
  'auth/email-already-in-use': 'Ese usuario ya existe. Entra con tu contraseña.',
  'auth/weak-password': 'Usa una contraseña más larga.',
  'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos.',
  'auth/network-request-failed': 'No hay conexión. Intenta otra vez.',
  'auth/operation-not-allowed': 'Falta activar «Correo electrónico/contraseña» en Firebase Authentication.',
  'permission-denied': 'El servidor rechazó el cambio. Puede que el reto haya cerrado, que ese juego esté anulado o que falte publicar las reglas en Firebase.',
  unavailable: 'No hay conexión. Intenta otra vez.',
};

export function explain(error: unknown): string {
  if (error instanceof UserError) return error.message;
  console.error(error);
  const code = (error as { code?: string } | null)?.code ?? '';
  return MESSAGES[code] ?? 'Algo falló y no se guardó. Intenta otra vez.';
}
