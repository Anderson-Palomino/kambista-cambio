import type { Rol } from '../domain/usuario';

export interface PasswordHasher {
  hash(texto: string): Promise<string>;
  comparar(texto: string, hash: string): Promise<boolean>;
}

export interface ContenidoToken {
  sub: string;
  rol: Rol;
}

export interface TokenService {
  firmar(contenido: ContenidoToken): Promise<string>;
  /** Lanza TokenInvalidoError si el token fue alterado o venció. */
  verificar(token: string): Promise<ContenidoToken>;
}

export interface ResultadoIntento {
  permitido: boolean;
  reintentarEnSegundos: number;
}

export interface LimitadorIntentos {
  /** Cuenta un intento y dice si puede continuar. */
  consumir(clave: string): ResultadoIntento;
  limpiar(clave: string): void;
}
