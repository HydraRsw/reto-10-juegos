import { normalize } from '../domain/challenge';
import { UserError } from './types';

/** "Andrés" y "andres" son el mismo usuario. */
export function loginKey(username: string): string {
  const key = normalize(username);
  if (!/^[a-z0-9._-]{3,20}$/.test(key)) {
    throw new UserError('El usuario debe tener de 3 a 20 letras o números, sin espacios.');
  }
  return key;
}
