import { compare, hash } from 'bcrypt';
import type { PasswordHasher } from '../application/puertos';

const COSTO = 12;

export class BcryptHasher implements PasswordHasher {
  hash(texto: string): Promise<string> {
    return hash(texto, COSTO);
  }

  comparar(texto: string, hashGuardado: string): Promise<boolean> {
    return compare(texto, hashGuardado);
  }
}
