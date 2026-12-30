export type Rol = 'user' | 'admin';

export interface Usuario {
  readonly id: string;
  readonly nombre: string;
  readonly email: string;
  readonly passwordHash: string;
  readonly rol: Rol;
}

export type NuevoUsuario = Omit<Usuario, 'id'>;

export type UsuarioPublico = Pick<Usuario, 'id' | 'nombre' | 'email' | 'rol'>;

export function normalizarEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Copia campo por campo, para que un dato sensible nuevo no se filtre por accidente. */
export function aUsuarioPublico(usuario: Usuario): UsuarioPublico {
  return {
    id: usuario.id,
    nombre: usuario.nombre,
    email: usuario.email,
    rol: usuario.rol,
  };
}
