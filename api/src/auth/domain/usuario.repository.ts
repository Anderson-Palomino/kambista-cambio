import type { NuevoUsuario, Rol, Usuario } from './usuario';

export interface UsuarioRepository {
  buscarPorEmail(email: string): Promise<Usuario | null>;
  buscarPorId(id: string): Promise<Usuario | null>;
  /** Lanza EmailYaRegistradoError si el email ya existe. */
  crear(datos: NuevoUsuario): Promise<Usuario>;
  asignarRol(id: string, rol: Rol): Promise<void>;
}
